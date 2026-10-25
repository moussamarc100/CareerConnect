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