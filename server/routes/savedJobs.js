const express = require("express");
const { readData, writeData } = require("../utils/database");
const requireLogin = require("../middleware/requireLogin");
const { hasApplied, checkDeadlines } = require("../utils/notifications");

const router = express.Router();

// Only job seekers ("employee" accounts) can save jobs.
function getJobSeeker(req) {
    const users = readData("users");
    const user = users.find((account) => account.id === req.session.userId);
    return user && user.role === "employee" ? user : null;
}

// GET /api/saved-jobs -> the logged-in job seeker's saved jobs (newest first), joined with jobs.json
router.get("/", requireLogin, (req, res) => {
    try {
        const user = getJobSeeker(req);
        if (!user) {
            return res.status(403).json({ message: "Only job seekers can save jobs." });
        }

        const jobsById = new Map(readData("jobs").map((job) => [job.id, job]));
        const applications = readData("applications");

        const savedJobs = readData("savedJobs")
            .filter((saved) => saved.userId === user.id)
            .map((saved) => {
                const job = jobsById.get(saved.jobId);
                return {
                    jobId: saved.jobId,
                    savedAt: saved.savedAt,
                    title: job ? job.title : "Job no longer available",
                    company: job ? job.company : "",
                    location: job ? job.location : "",
                    type: job ? job.type : "",
                    salaryRange: job ? job.salaryRange : null,
                    description: job ? job.description : "",
                    deadline: job ? job.deadline : "",
                    status: job ? job.status : "closed",
                    applied: hasApplied(applications, user.id, saved.jobId),
                };
            })
            .sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt));

        return res.json({ savedJobs });
    } catch (error) {
        console.error("Could not load saved jobs:", error.message);
        return res.status(500).json({ message: "Could not load your saved jobs." });
    }
});

// POST /api/saved-jobs/:jobId -> save a job
router.post("/:jobId", requireLogin, (req, res) => {
    try {
        const user = getJobSeeker(req);
        if (!user) {
            return res.status(403).json({ message: "Only job seekers can save jobs." });
        }

        const job = readData("jobs").find((item) => item.id === req.params.jobId);
        if (!job) {
            return res.status(404).json({ message: "Job posting not found." });
        }

        const savedJobs = readData("savedJobs");
        if (savedJobs.some((saved) => saved.userId === user.id && saved.jobId === job.id)) {
            return res.json({ message: "Job already saved.", jobId: job.id });
        }

        savedJobs.push({ userId: user.id, jobId: job.id, savedAt: new Date().toISOString() });
        writeData("savedJobs", savedJobs);

        // If the deadline is already close, create the reminder right away.
        checkDeadlines();

        return res.status(201).json({ message: "Job saved.", jobId: job.id });
    } catch (error) {
        console.error("Could not save job:", error.message);
        return res.status(500).json({ message: "Could not save this job." });
    }
});

// DELETE /api/saved-jobs/:jobId -> unsave a job
router.delete("/:jobId", requireLogin, (req, res) => {
    try {
        const user = getJobSeeker(req);
        if (!user) {
            return res.status(403).json({ message: "Only job seekers can save jobs." });
        }

        const savedJobs = readData("savedJobs");
        const remaining = savedJobs.filter(
            (saved) => !(saved.userId === user.id && saved.jobId === req.params.jobId)
        );

        if (remaining.length === savedJobs.length) {
            return res.status(404).json({ message: "This job is not in your saved jobs." });
        }

        writeData("savedJobs", remaining);
        return res.json({ message: "Job removed from saved jobs.", jobId: req.params.jobId });
    } catch (error) {
        console.error("Could not unsave job:", error.message);
        return res.status(500).json({ message: "Could not remove this job." });
    }
});

module.exports = router;
