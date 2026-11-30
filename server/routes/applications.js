const express = require("express");
const { readData, writeData } = require("../utils/database");
const requireLogin = require("../middleware/requireLogin");
const { getHistory } = require("../utils/applicationHistory");
const { notifyStatusChange, notifyNewApplication } = require("../utils/notifications");
const { sendResumeFile } = require("../utils/resumeStorage");
const { computeStats } = require("../utils/applicationStats");
const { findResume, getPrimaryResume } = require("../utils/resumes");
const { publicInterview } = require("../utils/interview");

const router = express.Router();

// Shown when an application points to a job that no longer exists.
const MISSING_JOB_TITLE = "Job no longer available";

// Joins one application with its job so the frontend gets everything in one object.
function buildApplication(application, jobsById) {
    const job = jobsById.get(application.jobId);

    return {
        id: application.id,
        jobId: application.jobId,
        jobTitle: job ? job.title : MISSING_JOB_TITLE,
        company: job ? job.company : "",
        appliedAt: application.appliedAt,
        status: application.status,
        notes: application.notes || "",
        resumeLabel: application.resumeLabel || application.resumeName || "",
        interview: publicInterview(application.interview),
        // US#06-SP4: every status change with its date, for the timeline on My Applications.
        history: getHistory(application),
    };
}

// GET /api/applications/me -> the logged-in job seeker's applications (newest first),
// each one joined with its job from jobs.json
router.get("/me", requireLogin, (req, res) => {
    try {
        const users = readData("users");
        const user = users.find((account) => account.id === req.session.userId);

        if (!user) {
            return res.status(404).json({ message: "Account not found." });
        }

        if (user.role !== "employee") {
            return res.status(403).json({
                message: "Only job seekers have an application history.",
            });
        }

        const jobsById = new Map(readData("jobs").map((job) => [job.id, job]));

        const applications = readData("applications")
            .filter((application) => application.userId === user.id)
            .map((application) => buildApplication(application, jobsById))
            .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt));

        return res.json({ applications });
    } catch (error) {
        console.error("Could not load applications:", error.message);
        return res.status(500).json({ message: "Could not load your applications." });
    }
});

// GET /api/applications/me/stats -> summary numbers for the logged-in job seeker only
router.get("/me/stats", requireLogin, (req, res) => {
    try {
        const user = readData("users").find((account) => account.id === req.session.userId);

        if (!user) {
            return res.status(404).json({ message: "Account not found." });
        }

        if (user.role !== "employee") {
            return res.status(403).json({ message: "Only job seekers have application stats." });
        }

        const mine = readData("applications").filter((application) => application.userId === user.id);

        return res.json({ stats: computeStats(mine) });
    } catch (error) {
        console.error("Could not load stats:", error.message);
        return res.status(500).json({ message: "Could not load your stats." });
    }
});

// POST /api/applications -> a job seeker applies to an open job with the resume from their profile
router.post("/", requireLogin, (req, res) => {
    try {
        const users = readData("users");
        const user = users.find((account) => account.id === req.session.userId);

        if (!user) {
            return res.status(404).json({ message: "Account not found." });
        }

        if (user.role !== "employee") {
            return res.status(403).json({ message: "Only job seekers can apply to jobs." });
        }

        const jobId = String((req.body && req.body.jobId) || "").trim();
        const coverNote = String((req.body && req.body.coverNote) || "").trim();

        if (!jobId) {
            return res.status(400).json({ message: "jobId is required." });
        }

        if (coverNote.length > 1000) {
            return res.status(400).json({ message: "The cover note must be 1000 characters or less." });
        }

        const job = readData("jobs").find((item) => item.id === jobId);

        if (!job) {
            return res.status(404).json({ message: "This job is not available." });
        }

        // US#06-SP4: a closed or archived posting gets a clear reason instead of a generic 404.
        if (job.status !== "open") {
            return res.status(409).json({
                message: "This job is closed and no longer accepts applications.",
            });
        }

        // Deadline is a date like "2026-12-01"; applying is allowed until the end of that day.
        const today = new Date().toISOString().slice(0, 10);
        if (job.deadline && today > job.deadline) {
            return res.status(400).json({ message: "The deadline for this job has passed." });
        }

        const applications = readData("applications");

        if (applications.some((item) => item.userId === user.id && item.jobId === job.id && item.status !== "Withdrawn")) {
            return res.status(409).json({ message: "You have already applied to this job." });
        }

        const profile = readData("profiles").find((entry) => entry.userId === user.id);

        // US-33: the job seeker may choose one of their own resumes. Otherwise the primary one is used.
        const requestedResumeId = req.body && req.body.resumeId;
        let resume;

        if (requestedResumeId !== undefined && requestedResumeId !== null && requestedResumeId !== "") {
            resume = typeof requestedResumeId === "string" ? findResume(profile, requestedResumeId) : null;
            if (!resume) {
                return res.status(400).json({ message: "Please choose one of your own resumes." });
            }
        } else {
            resume = getPrimaryResume(profile);
        }

        if (!resume) {
            return res.status(400).json({
                message: "Please upload your resume in your profile before applying.",
            });
        }

        const now = new Date().toISOString();

        const application = {
            id: `app-${Date.now()}`,
            userId: user.id,
            jobId: job.id,
            // A copy of the chosen resume is kept, so renaming or deleting it later changes nothing here.
            resumeId: resume.id,
            resumeName: resume.fileName || null,
            resumeLabel: resume.label || null,
            coverNote,
            notes: "",
            shortlisted: false,
            recruiterNotes: "",
            status: "Applied",
            history: [{ status: "Applied", changedAt: now }],
            appliedAt: now,
        };

        applications.push(application);
        writeData("applications", applications);

        // The application is already saved. A notification failure must not cancel it.
        try {
            notifyNewApplication(application, job, user);
        } catch (error) {
            console.error("Could not notify recruiter:", error.message);
        }

        return res.status(201).json({
            message: "Your application was submitted successfully.",
            application: {
                id: application.id,
                jobId: application.jobId,
                status: application.status,
                appliedAt: application.appliedAt,
            },
        });
    } catch (error) {
        console.error("Could not submit application:", error.message);
        return res.status(500).json({ message: "Could not submit your application." });
    }
});

// PATCH /api/applications/:id/notes -> the job seeker adds, edits or deletes (empty text) a private note
router.patch("/:id/notes", requireLogin, (req, res) => {
    try {
        const applications = readData("applications");
        const application = applications.find((item) => item.id === req.params.id);

        // Same answer for an unknown id and for someone else's application.
        if (!application || application.userId !== req.session.userId) {
            return res.status(404).json({ message: "Application not found." });
        }

        if (!req.body || typeof req.body.notes !== "string") {
            return res.status(400).json({ message: "notes must be text." });
        }

        const notes = req.body.notes.trim();

        if (notes.length > 2000) {
            return res.status(400).json({ message: "Notes must be 2000 characters or less." });
        }

        application.notes = notes;
        writeData("applications", applications);

        return res.json({ message: notes ? "Note saved." : "Note deleted.", notes });
    } catch (error) {
        console.error("Could not save note:", error.message);
        return res.status(500).json({ message: "Could not save your note." });
    }
});

// A job seeker can withdraw only their own application while it is still Applied.
router.patch("/:id/withdraw", requireLogin, (req, res) => {
    try {
        const user = readData("users").find((account) => account.id === req.session.userId);
        if (!user || user.role !== "employee") {
            return res.status(403).json({ message: "Only job seekers can withdraw applications." });
        }
        const applications = readData("applications");
        const application = applications.find((item) => item.id === req.params.id);
        if (!application || application.userId !== user.id) {
            return res.status(404).json({ message: "Application not found." });
        }
        if (application.status !== "Applied") {
            return res.status(409).json({ message: "Only Applied applications can be withdrawn." });
        }
        const history = getHistory(application);
        history.push({ status: "Withdrawn", changedAt: new Date().toISOString(), changedBy: user.id });
        application.status = "Withdrawn";
        application.history = history;
        writeData("applications", applications);
        return res.json({
            message: "Application withdrawn.",
            application: { id: application.id, status: application.status, history },
        });
    } catch (error) {
        console.error("Could not withdraw application:", error.message);
        return res.status(500).json({ message: "Could not withdraw your application. Please try again." });
    }
});

const ALLOWED_STATUSES = ["Under Review", "Interview", "Offered", "Rejected"];

// US#06-SP4: an application only moves forward: Applied -> Under Review -> Interview -> Offered.
// "Rejected" can happen at any stage (even after an offer), and nothing changes after "Rejected".
const STATUS_ORDER = ["Applied", "Under Review", "Interview", "Offered"];
const FINAL_STATUSES = ["Rejected"];

function isForwardChange(from, to) {
    if (FINAL_STATUSES.includes(from)) {
        return false;
    }
    if (to === "Rejected") {
        return true;
    }
    return STATUS_ORDER.indexOf(to) > STATUS_ORDER.indexOf(from);
}

function getRecruiter(req) {
    const users = readData("users");
    const user = users.find((account) => account.id === req.session.userId);
    return user && user.role === "employer" ? user : null;
}

router.patch("/:id/status", requireLogin, (req, res) => {
    try {
        const recruiter = getRecruiter(req);
        if (!recruiter) {
            return res.status(403).json({ message: "Only recruiters can update application statuses." });
        }

        const applications = readData("applications");
        const application = applications.find((item) => item.id === req.params.id);
        if (!application) {
            return res.status(404).json({ message: "Application not found." });
        }

        const job = readData("jobs").find((item) => item.id === application.jobId);
        if (!job || job.recruiterId !== recruiter.id) {
            return res.status(403).json({
                message: "You can only update applications for your own postings.",
            });
        }

        // A withdrawn application must not be reopened by a recruiter.
        if (application.status === "Withdrawn") {
            return res.status(409).json({ message: "This application has been withdrawn." });
        }

        const status = req.body && req.body.status;
        if (!ALLOWED_STATUSES.includes(status)) {
            return res.status(400).json({
                message: `Status must be one of: ${ALLOWED_STATUSES.join(", ")}.`,
            });
        }

        const history = getHistory(application);

        if (application.status === status) {
            return res.json({
                message: "Status unchanged.",
                application: { id: application.id, status: application.status, history },
            });
        }

        if (!isForwardChange(application.status, status)) {
            return res.status(409).json({
                message: `An application cannot go from "${application.status}" back to "${status}".`,
            });
        }

        history.push({
            status,
            changedAt: new Date().toISOString(),
            changedBy: recruiter.id,
        });

        application.status = status;
        application.history = history;
        writeData("applications", applications);

        // Let the job seeker know their status changed (US-09).
        // A failure here must not undo the status update itself.
        try {
            notifyStatusChange(application, job, status);
        } catch (notifyError) {
            console.error("Could not create status notification:", notifyError.message);
        }

        return res.json({
            message: "Status updated.",
            application: { id: application.id, status: application.status, history },
        });
    } catch (error) {
        console.error("Could not update application status:", error.message);
        return res.status(500).json({ message: "Could not update the application status." });
    }
});

// GET /api/applications/:id/resume -> the resume submitted with an application.
// Only the recruiter who owns the job posting can open it.
router.get("/:id/resume", requireLogin, (req, res) => {
    try {
        const recruiter = getRecruiter(req);
        if (!recruiter) {
            return res.status(403).json({ message: "Only recruiters can view applicant resumes." });
        }

        const application = readData("applications").find((item) => item.id === req.params.id);
        if (!application) {
            return res.status(404).json({ message: "Application not found." });
        }

        const job = readData("jobs").find((item) => item.id === application.jobId);
        if (!job || job.recruiterId !== recruiter.id) {
            return res.status(403).json({
                message: "You can only view resumes for your own postings.",
            });
        }

        if (application.status === "Withdrawn" || !application.resumeId) {
            return res.status(404).json({ message: "No resume is available for this application." });
        }

        return sendResumeFile(res, application.resumeId, application.resumeName);
    } catch (error) {
        console.error("Could not load applicant resume:", error.message);
        return res.status(500).json({ message: "Could not load the resume." });
    }
});

// Both recruiter actions use the same ownership check.
function requireApplicationOwner(req, res, next) {
    try {
        const recruiter = getRecruiter(req);
        if (!recruiter) {
            return res.status(403).json({ message: "Only recruiters can edit candidate details." });
        }
        const applications = readData("applications");
        const application = applications.find((item) => item.id === req.params.id);
        if (!application) {
            return res.status(404).json({ message: "Application not found." });
        }
        const job = readData("jobs").find((item) => item.id === application.jobId);
        if (!job || job.recruiterId !== recruiter.id) {
            return res.status(403).json({ message: "You can only edit candidates for your own postings." });
        }
        if (application.status === "Withdrawn") {
            return res.status(409).json({ message: "This application has been withdrawn." });
        }
        // Keep the records for the next function so we only read them once.
        req.applications = applications;
        req.application = application;
        next();
    } catch (error) {
        console.error("Could not load candidate:", error.message);
        return res.status(500).json({ message: "Could not load candidate." });
    }
}

router.patch("/:id/shortlist", requireLogin, requireApplicationOwner, (req, res) => {
    if (!req.body || typeof req.body.shortlisted !== "boolean") {
        return res.status(400).json({ message: "shortlisted must be true or false." });
    }
    try {
        req.application.shortlisted = req.body.shortlisted;
        writeData("applications", req.applications);
        return res.json({ shortlisted: req.application.shortlisted });
    } catch (error) {
        console.error("Could not save shortlist:", error.message);
        return res.status(500).json({ message: "Could not save shortlist." });
    }
});

router.patch("/:id/recruiter-notes", requireLogin, requireApplicationOwner, (req, res) => {
    if (!req.body || typeof req.body.recruiterNotes !== "string") {
        return res.status(400).json({ message: "Recruiter notes must be text." });
    }
    const notes = req.body.recruiterNotes.trim();
    if (notes.length > 2000) {
        return res.status(400).json({ message: "Keep recruiter notes to 2000 characters or less." });
    }
    try {
        // An empty string clears the note. Job-seeker responses never include this field.
        req.application.recruiterNotes = notes;
        writeData("applications", req.applications);
        return res.json({ recruiterNotes: notes });
    } catch (error) {
        console.error("Could not save recruiter notes:", error.message);
        return res.status(500).json({ message: "Could not save recruiter notes." });
    }
});

module.exports = router;
