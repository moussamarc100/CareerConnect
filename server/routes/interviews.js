const express = require("express");
const { readData, writeData } = require("../utils/database");
const requireLogin = require("../middleware/requireLogin");
const { getHistory } = require("../utils/applicationHistory");
const { validateInterviewInput, publicInterview } = require("../utils/interview");
const { buildInterviewIcs } = require("../utils/interviewCalendar");
const { notifyInterviewScheduled, notifyInterviewResponse } = require("../utils/notifications");

// US-32: recruiters schedule interviews, job seekers answer them and add them to their calendar.
const router = express.Router();

function getUser(req, role) {
    const user = readData("users").find((account) => account.id === req.session.userId);
    return user && user.role === role ? user : null;
}

// PATCH /api/applications/:id/interview -> the recruiter who owns the posting schedules (or reschedules)
router.patch("/:id/interview", requireLogin, (req, res) => {
    try {
        const recruiter = getUser(req, "employer");
        if (!recruiter) {
            return res.status(403).json({ message: "Only recruiters can schedule interviews." });
        }

        const applications = readData("applications");
        const application = applications.find((item) => item.id === req.params.id);
        if (!application) {
            return res.status(404).json({ message: "Application not found." });
        }

        const job = readData("jobs").find((item) => item.id === application.jobId);
        if (!job || job.recruiterId !== recruiter.id) {
            return res.status(403).json({ message: "You can only schedule interviews for your own postings." });
        }

        if (application.status === "Withdrawn") {
            return res.status(409).json({ message: "This application has been withdrawn." });
        }
        if (application.status === "Offered" || application.status === "Rejected") {
            return res.status(409).json({ message: "This application has already been decided." });
        }

        const checked = validateInterviewInput(req.body);
        if (checked.error) {
            return res.status(400).json({ message: checked.error });
        }

        const rescheduled = Boolean(application.interview);
        const now = new Date().toISOString();
        application.interview = {
            ...checked.interview,
            // A new or changed invitation must be answered again.
            response: "pending",
            respondedAt: null,
            scheduledBy: recruiter.id,
            updatedAt: now,
        };

        // Scheduling an interview moves the application to "Interview" and keeps the status history.
        if (application.status !== "Interview") {
            const history = getHistory(application);
            history.push({ status: "Interview", changedAt: now, changedBy: recruiter.id });
            application.status = "Interview";
            application.history = history;
        }
        writeData("applications", applications);

        // The interview is already saved. A notification failure must not cancel it.
        try {
            notifyInterviewScheduled(application, job, application.interview, { rescheduled });
        } catch (error) {
            console.error("Could not notify the job seeker:", error.message);
        }

        return res.json({
            message: rescheduled ? "Interview rescheduled." : "Interview scheduled.",
            application: {
                id: application.id,
                status: application.status,
                history: getHistory(application),
                interview: publicInterview(application.interview),
            },
        });
    } catch (error) {
        console.error("Could not schedule interview:", error.message);
        return res.status(500).json({ message: "Could not schedule the interview." });
    }
});

// Finds the job seeker's own application. Other people's applications look like they do not exist.
function findOwnApplication(req) {
    const applications = readData("applications");
    const application = applications.find(
        (item) => item.id === req.params.id && item.userId === req.session.userId
    );
    return { applications, application };
}

// PATCH /api/applications/:id/interview/response -> the job seeker accepts or declines
router.patch("/:id/interview/response", requireLogin, (req, res) => {
    try {
        const seeker = getUser(req, "employee");
        if (!seeker) {
            return res.status(403).json({ message: "Only job seekers can answer an interview invitation." });
        }

        const { applications, application } = findOwnApplication(req);
        if (!application || !application.interview) {
            return res.status(404).json({ message: "Interview not found." });
        }
        if (application.status === "Withdrawn") {
            return res.status(409).json({ message: "This application has been withdrawn." });
        }
        if (application.status !== "Interview") {
            return res.status(409).json({ message: "This interview invitation is no longer active." });
        }
        if (Date.parse(application.interview.scheduledAt) <= Date.now()) {
            return res.status(409).json({ message: "This interview has already taken place." });
        }

        const response = req.body && req.body.response;
        if (response !== "accepted" && response !== "declined") {
            return res.status(400).json({ message: 'The response must be "accepted" or "declined".' });
        }

        // Answering the same way twice succeeds without changing anything or notifying again.
        if (application.interview.response === response) {
            return res.json({
                message: "Response unchanged.",
                interview: publicInterview(application.interview),
            });
        }

        application.interview.response = response;
        application.interview.respondedAt = new Date().toISOString();
        writeData("applications", applications);

        try {
            const job = readData("jobs").find((item) => item.id === application.jobId);
            if (job) {
                notifyInterviewResponse(application, job, seeker, response);
            }
        } catch (error) {
            console.error("Could not notify the recruiter:", error.message);
        }

        return res.json({
            message: response === "accepted" ? "Interview accepted." : "Interview declined.",
            interview: publicInterview(application.interview),
        });
    } catch (error) {
        console.error("Could not save interview response:", error.message);
        return res.status(500).json({ message: "Could not save your answer." });
    }
});

// GET /api/applications/:id/interview.ics -> a calendar file for the job seeker's own interview
router.get("/:id/interview.ics", requireLogin, (req, res) => {
    try {
        const seeker = getUser(req, "employee");
        if (!seeker) {
            return res.status(403).json({ message: "Only job seekers can download their interview." });
        }

        const { application } = findOwnApplication(req);
        if (!application || !application.interview || application.status === "Withdrawn") {
            return res.status(404).json({ message: "Interview not found." });
        }

        const job = readData("jobs").find((item) => item.id === application.jobId);
        res.setHeader("Content-Type", "text/calendar; charset=utf-8");
        res.setHeader("Content-Disposition", 'attachment; filename="interview.ics"');
        res.setHeader("X-Content-Type-Options", "nosniff");
        return res.send(buildInterviewIcs(application, job));
    } catch (error) {
        console.error("Could not create calendar file:", error.message);
        return res.status(500).json({ message: "Could not create the calendar file." });
    }
});

module.exports = router;
