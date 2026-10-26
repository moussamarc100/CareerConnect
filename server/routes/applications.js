const express = require("express");
const { readData, writeData } = require("../utils/database");
const requireLogin = require("../middleware/requireLogin");
const { getHistory } = require("../utils/applicationHistory");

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

        if (!job || job.status !== "open") {
            return res.status(404).json({ message: "This job is not available." });
        }

        // Deadline is a date like "2026-12-01"; applying is allowed until the end of that day.
        const today = new Date().toISOString().slice(0, 10);
        if (job.deadline && today > job.deadline) {
            return res.status(400).json({ message: "The deadline for this job has passed." });
        }

        const applications = readData("applications");

        if (applications.some((item) => item.userId === user.id && item.jobId === job.id)) {
            return res.status(409).json({ message: "You have already applied to this job." });
        }

        const profile = readData("profiles").find((entry) => entry.userId === user.id);

        if (!profile || !profile.resumeId) {
            return res.status(400).json({
                message: "Please upload your resume in your profile before applying.",
            });
        }

        const now = new Date().toISOString();

        const application = {
            id: `app-${Date.now()}`,
            userId: user.id,
            jobId: job.id,
            resumeId: profile.resumeId,
            resumeName: profile.resumeName || null,
            coverNote,
            notes: "",
            status: "Applied",
            history: [{ status: "Applied", changedAt: now }],
            appliedAt: now,
        };

        applications.push(application);
        writeData("applications", applications);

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

const ALLOWED_STATUSES = ["Interview", "Offered", "Rejected"];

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

        history.push({
            status,
            changedAt: new Date().toISOString(),
            changedBy: recruiter.id,
        });

        application.status = status;
        application.history = history;
        writeData("applications", applications);

        return res.json({
            message: "Status updated.",
            application: { id: application.id, status: application.status, history },
        });
    } catch (error) {
        console.error("Could not update application status:", error.message);
        return res.status(500).json({ message: "Could not update the application status." });
    }
});

module.exports = router;