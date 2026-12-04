const express = require("express");
const { randomUUID } = require("crypto");
const { readData, writeData } = require("../utils/database");
const requireLogin = require("../middleware/requireLogin");
const { getHistory } = require("../utils/applicationHistory");
const { publicInterview } = require("../utils/interview");
const { computeRecruiterStats } = require("../utils/recruiterStats");

const router = express.Router();

// Case-insensitive "contains" check.
function contains(text, search) {
    return String(text || "").toLowerCase().includes(search.toLowerCase());
}

// US#05-SP4: page size used when the request does not give one, and the largest allowed.
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;

// Reads a whole number >= 1 from the query string. Missing -> fallback; anything else -> null (invalid).
function readPositiveInt(text, fallback) {
    const value = String(text === undefined ? "" : text).trim();
    if (value === "") {
        return fallback;
    }
    if (!/^\d+$/.test(value) || Number(value) < 1) {
        return null;
    }
    return Number(value);
}

// GET /api/jobs?keyword=&location=&type=&minSalary=&page=&pageSize=
// -> one page of open jobs matching every filter given, plus the total count (US#05-SP4)
router.get("/", requireLogin, (req, res) => {
    try {
        const keyword = String(req.query.keyword || "").trim();
        const location = String(req.query.location || "").trim();
        const type = String(req.query.type || "").trim();
        const minSalaryText = String(req.query.minSalary || "").trim();

        let minSalary = null;
        if (minSalaryText !== "") {
            minSalary = Number(minSalaryText);
            if (Number.isNaN(minSalary)) {
                return res.status(400).json({ message: "minSalary must be a number." });
            }
        }

        const page = readPositiveInt(req.query.page, 1);
        if (page === null) {
            return res.status(400).json({ message: "page must be a whole number of 1 or more." });
        }

        const pageSize = readPositiveInt(req.query.pageSize, DEFAULT_PAGE_SIZE);
        if (pageSize === null || pageSize > MAX_PAGE_SIZE) {
            return res.status(400).json({
                message: `pageSize must be a whole number from 1 to ${MAX_PAGE_SIZE}.`,
            });
        }

        // "contains" is a plain text match (no regex), so symbols like %, * or ( in the keyword are safe.
        const matches = readData("jobs").filter((job) => {
            if (job.status !== "open") {
                return false;
            }
            if (
                keyword &&
                !contains(job.title, keyword) &&
                !contains(job.company, keyword) &&
                !contains(job.description, keyword)
            ) {
                return false;
            }
            if (location && !contains(job.location, location)) {
                return false;
            }
            if (type && String(job.type || "").toLowerCase() !== type.toLowerCase()) {
                return false;
            }
            if (minSalary !== null && !(job.salaryRange && job.salaryRange.max >= minSalary)) {
                return false;
            }
            return true;
        });

        const total = matches.length;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        const start = (page - 1) * pageSize;
        const jobs = matches.slice(start, start + pageSize);

        return res.json({ jobs, total, page, pageSize, totalPages });
    } catch (error) {
        console.error("Could not load jobs:", error.message);
        return res.status(500).json({ message: "Could not load job postings." });
    }
});

function getRecruiter(req) {
    const users = readData("users");
    const user = users.find((account) => account.id === req.session.userId);
    return user && user.role === "employer" ? user : null;
}

// Today as "YYYY-MM-DD" in the server's local time (deadlines use the same format).
function todayString() {
    const now = new Date();
    const pad = (number) => String(number).padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

// "2099-02-30" passes Date.parse, so check that the date survives a round trip unchanged.
function isRealCalendarDate(text) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
        return false;
    }
    const date = new Date(`${text}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

const JOB_TEXT_LABELS = {
    title: "Job title",
    company: "Company",
    location: "Location",
    type: "Job type",
    description: "Description",
    deadline: "Application deadline",
};

function readSalary(value) {
    return value === undefined || value === null || value === "" ? NaN : Number(value);
}

// Returns { fields } when everything is valid, or { errors } with one message per bad field.
// currentDeadline: when editing, keeping the saved deadline is always allowed, even if it has
// passed, so a recruiter can still fix the text of an old posting that has applications.
function cleanJobFields(body, { currentDeadline } = {}) {
    const input = body || {};
    const errors = {};
    const fields = {};

    for (const [name, label] of Object.entries(JOB_TEXT_LABELS)) {
        const value = input[name];
        if (typeof value !== "string" || !value.trim()) {
            errors[name] = `${label} is required.`;
        } else {
            fields[name] = value.trim();
        }
    }

    const range = input.salaryRange && typeof input.salaryRange === "object" ? input.salaryRange : {};
    const min = readSalary(range.min);
    const max = readSalary(range.max);

    if (!Number.isFinite(min) || min < 0) {
        errors.salaryMin = "Minimum salary must be a number of 0 or more.";
    }
    if (!Number.isFinite(max) || max < 0) {
        errors.salaryMax = "Maximum salary must be a number of 0 or more.";
    }
    if (!errors.salaryMin && !errors.salaryMax && max < min) {
        errors.salaryMax = "Maximum salary must be at least the minimum salary.";
    }

    if (fields.deadline) {
        if (!isRealCalendarDate(fields.deadline)) {
            errors.deadline = "Application deadline must be a valid date.";
        } else if (fields.deadline < todayString() && fields.deadline !== currentDeadline) {
            errors.deadline = "Application deadline cannot be in the past.";
        }
    }

    if (Object.keys(errors).length > 0) {
        return { errors };
    }

    fields.salaryRange = { min, max };
    return { fields };
}

router.get("/mine", requireLogin, (req, res) => {
    const recruiter = getRecruiter(req);
    if (!recruiter) {
        return res.status(403).json({ message: "Only recruiters can view their postings." });
    }

    // US-21: each posting carries how many applications it has received (withdrawn ones
    // excluded) and how many are still "Applied", i.e. waiting for the recruiter's review.
    const applications = readData("applications");
    const jobs = readData("jobs")
        .filter((job) => job.recruiterId === recruiter.id)
        .map((job) => {
            const active = applications.filter(
                (application) => application.jobId === job.id && application.status !== "Withdrawn"
            );
            return {
                ...job,
                applicationCount: active.length,
                appliedCount: active.filter((application) => application.status === "Applied").length,
            };
        });
    return res.json({ jobs });
});

// GET /api/jobs/mine/stats?weeks=12 -> the recruiter's pipeline (applicants per status across
// all their postings) and applications received per week (US#09-SP4). Declared before "/:id".
router.get("/mine/stats", requireLogin, (req, res) => {
    try {
        const recruiter = getRecruiter(req);
        if (!recruiter) {
            return res.status(403).json({ message: "Only recruiters can view hiring analytics." });
        }

        const weeks = readPositiveInt(req.query.weeks, 12);
        if (weeks === null || weeks > 52) {
            return res.status(400).json({ message: "weeks must be a whole number from 1 to 52." });
        }

        const stats = computeRecruiterStats(recruiter.id, readData("jobs"), readData("applications"), weeks);
        return res.json({ stats });
    } catch (error) {
        console.error("Could not load recruiter stats:", error.message);
        return res.status(500).json({ message: "Could not load your hiring analytics." });
    }
});

// GET /api/jobs/:id -> one job posting with its full description (job details page)
router.get("/:id", requireLogin, (req, res) => {
    try {
        const job = readData("jobs").find((item) => item.id === req.params.id);

        if (!job) {
            return res.status(404).json({ message: "Job posting not found." });
        }

        return res.json({ job });
    } catch (error) {
        console.error("Could not load job:", error.message);
        return res.status(500).json({ message: "Could not load the job posting." });
    }
});

// One applicant as the recruiter sees them (shared by the list and the detail view).
function buildApplicant(application, users, profiles) {
    const applicant = users.find((account) => account.id === application.userId);
    const profile = profiles.find((entry) => entry.userId === application.userId);

    return {
        id: application.id,
        applicantName: applicant ? applicant.fullName : "Unknown applicant",
        applicantEmail: applicant ? applicant.email : "",
        headline: profile && profile.headline ? profile.headline : "",
        coverNote: application.coverNote || "",
        appliedAt: application.appliedAt,
        status: application.status,
        resumeUrl: application.resumeId ? `/api/applications/${application.id}/resume` : "",
        // The name the job seeker gave this resume when applying (older applications only have the file name).
        resumeLabel: application.resumeLabel || application.resumeName || "",
        interview: publicInterview(application.interview),
        history: getHistory(application),
        // Older applications have no fields yet, so use empty defaults.
        shortlisted: application.shortlisted === true,
        recruiterNotes: application.recruiterNotes || "",
    };
}

router.get("/:id/applications", requireLogin, (req, res) => {
    try {
        const recruiter = getRecruiter(req);
        if (!recruiter) {
            return res.status(403).json({ message: "Only recruiters can view applicants." });
        }

        const job = readData("jobs").find((item) => item.id === req.params.id);
        if (!job) {
            return res.status(404).json({ message: "Job posting not found." });
        }

        if (job.recruiterId !== recruiter.id) {
            return res.status(403).json({
                message: "You can only view applicants for your own postings.",
            });
        }

        const users = readData("users");
        const profiles = readData("profiles");

        const applications = readData("applications")
            .filter((application) => application.jobId === job.id && application.status !== "Withdrawn")
            .map((application) => buildApplicant(application, users, profiles))
            .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt));

        return res.json({
            job: {
                id: job.id,
                title: job.title,
                company: job.company,
                location: job.location,
                status: job.status,
            },
            applications,
        });
    } catch (error) {
        console.error("Could not load applicants:", error.message);
        return res.status(500).json({ message: "Could not load applicants." });
    }
});

// GET /api/jobs/:id/applications/:applicationId -> one candidate's full application
router.get("/:id/applications/:applicationId", requireLogin, (req, res) => {
    try {
        const recruiter = getRecruiter(req);
        if (!recruiter) {
            return res.status(403).json({ message: "Only recruiters can view applicants." });
        }

        const job = readData("jobs").find((item) => item.id === req.params.id);
        if (!job) {
            return res.status(404).json({ message: "Job posting not found." });
        }

        if (job.recruiterId !== recruiter.id) {
            return res.status(403).json({
                message: "You can only view applicants for your own postings.",
            });
        }

        const application = readData("applications").find(
            (item) => item.id === req.params.applicationId && item.jobId === job.id
        );
        if (!application || application.status === "Withdrawn") {
            return res.status(404).json({ message: "Application not found." });
        }

        return res.json({
            job: {
                id: job.id,
                title: job.title,
                company: job.company,
                location: job.location,
                status: job.status,
            },
            application: buildApplicant(application, readData("users"), readData("profiles")),
        });
    } catch (error) {
        console.error("Could not load application:", error.message);
        return res.status(500).json({ message: "Could not load the application." });
    }
});

router.post("/", requireLogin, (req, res) => {
    const recruiter = getRecruiter(req);
    if (!recruiter) {
        return res.status(403).json({ message: "Only recruiters can create job postings." });
    }

       const cleaned = cleanJobFields(req.body);
    if (cleaned.errors) {
        return res.status(400).json({
            message: "Please fix the highlighted fields.",
            errors: cleaned.errors,
        });
    }

    const newJob = {
        id: randomUUID(),
        recruiterId: recruiter.id,
        ...cleaned.fields,
        status: "open",
    };

    const jobs = readData("jobs");
    jobs.push(newJob);
    writeData("jobs", jobs);

    return res.status(201).json({ message: "Job posting created.", job: newJob });
});

router.put("/:id", requireLogin, (req, res) => {
    const recruiter = getRecruiter(req);
    if (!recruiter) {
        return res.status(403).json({ message: "Only recruiters can edit job postings." });
    }

    const jobs = readData("jobs");
    const job = jobs.find((item) => item.id === req.params.id);

    if (!job) {
        return res.status(404).json({ message: "Job posting not found." });
    }

    if (job.recruiterId !== recruiter.id) {
        return res.status(403).json({ message: "You can only edit your own postings." });
    }

        const cleaned = cleanJobFields(req.body, { currentDeadline: job.deadline });
    if (cleaned.errors) {
        return res.status(400).json({
            message: "Please fix the highlighted fields.",
            errors: cleaned.errors,
        });
    }
    Object.assign(job, cleaned.fields);
    writeData("jobs", jobs);

    return res.json({ message: "Job posting updated.", job });
});

router.patch("/:id/close", requireLogin, (req, res) => {
    const recruiter = getRecruiter(req);
    if (!recruiter) {
        return res.status(403).json({ message: "Only recruiters can close job postings." });
    }

    const jobs = readData("jobs");
    const job = jobs.find((item) => item.id === req.params.id);

    if (!job) {
        return res.status(404).json({ message: "Job posting not found." });
    }

    if (job.recruiterId !== recruiter.id) {
        return res.status(403).json({ message: "You can only close your own postings." });
    }

    job.status = "closed";
    writeData("jobs", jobs);

    return res.json({ message: "Job posting closed.", job });
});

// US-20: archive / reopen. Both only change job.status, so the posting's applications are
// untouched. GET /api/jobs only returns "open" postings, which keeps archived ones out of
// job search, and applying already requires an open posting.
function changeOwnJobStatus(req, res, { allowedFrom, newStatus, verb, doneMessage }) {
    const recruiter = getRecruiter(req);
    if (!recruiter) {
        return res.status(403).json({ message: `Only recruiters can ${verb} job postings.` });
    }

    const jobs = readData("jobs");
    const job = jobs.find((item) => item.id === req.params.id);

    if (!job) {
        return res.status(404).json({ message: "Job posting not found." });
    }

    if (job.recruiterId !== recruiter.id) {
        return res.status(403).json({ message: `You can only ${verb} your own postings.` });
    }

    if (!allowedFrom.includes(job.status)) {
        return res.status(409).json({ message: `This posting is already ${job.status}.` });
    }

    job.status = newStatus;
    writeData("jobs", jobs);

    return res.json({ message: doneMessage, job });
}

// PATCH /api/jobs/:id/archive -> open or closed posting becomes "archived"
router.patch("/:id/archive", requireLogin, (req, res) =>
    changeOwnJobStatus(req, res, {
        allowedFrom: ["open", "closed"],
        newStatus: "archived",
        verb: "archive",
        doneMessage: "Job posting archived.",
    })
);

// PATCH /api/jobs/:id/reopen -> archived (or closed) posting becomes "open" again
router.patch("/:id/reopen", requireLogin, (req, res) =>
    changeOwnJobStatus(req, res, {
        allowedFrom: ["archived", "closed"],
        newStatus: "open",
        verb: "reopen",
        doneMessage: "Job posting reopened.",
    })
);

module.exports = router;