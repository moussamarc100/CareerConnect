const express = require("express");
const { readData } = require("../utils/database");
const requireLogin = require("../middleware/requireLogin");
const { aiRateLimit } = require("../middleware/aiRateLimit");
const { readResumeFile } = require("../utils/resumeStorage");
const { extractResumeText, ResumeTextError } = require("../utils/resumeText");
const { getResumeFeedback, PROMPT_VERSION } = require("../utils/resumeFeedback");
const { AiServiceError } = require("../utils/aiClient");
const { findResume, getPrimaryResume } = require("../utils/resumes");
const { getSavedFeedback, saveFeedback } = require("../utils/feedbackStore");

const router = express.Router();

const AI_ERRORS = {
    not_configured: { status: 503, message: "AI feedback is not available right now. Please try again later." },
    timeout: { status: 504, message: "The AI service took too long to answer. Please try again." },
};

const DEFAULT_AI_ERROR = {
    status: 502,
    message: "The AI service could not give feedback right now. Please try again in a moment.",
};

function isGiven(value) {
    return value !== undefined && value !== null && value !== "";
}

function findJobSeeker(req) {
    const user = readData("users").find((account) => account.id === req.session.userId);

    if (!user) {
        return { error: { status: 404, message: "Account not found." } };
    }

    if (user.role !== "employee") {
        return { error: { status: 403, message: "Only job seekers can get resume feedback." } };
    }

    return { user, profile: readData("profiles").find((entry) => entry.userId === user.id) };
}

function chooseResume(profile, requestedId) {
    if (isGiven(requestedId)) {
        return typeof requestedId === "string" ? findResume(profile, requestedId) : null;
    }

    return getPrimaryResume(profile);
}

function publicFeedback(record, resume) {
    return {
        aiGenerated: true,
        promptVersion: record.promptVersion,
        generatedAt: record.generatedAt,
        resumeId: record.resumeId,
        resumeLabel: resume.label,
        resumeName: record.resumeName,
        jobId: record.jobId,
        jobTitle: record.jobTitle,
        feedback: record.feedback,
    };
}

router.get("/", requireLogin, (req, res) => {
    try {
        const { user, profile, error } = findJobSeeker(req);

        if (error) {
            return res.status(error.status).json({ message: error.message });
        }

        const resume = chooseResume(profile, req.query.resumeId);

        if (!resume) {
            if (isGiven(req.query.resumeId)) {
                return res.status(404).json({ message: "Resume not found." });
            }
            return res.json({ saved: null });
        }

        const record = getSavedFeedback(user.id, resume.id);

        return res.json({ saved: record ? publicFeedback(record, resume) : null });
    } catch (error) {
        console.error("Could not load saved resume feedback:", error.message);
        return res.status(500).json({ message: "Could not load your saved feedback." });
    }
});

// Each POST is one call to the AI provider, so it counts against the per-user
// AI limit (10 per hour by default, see middleware/aiRateLimit.js).
router.post("/", requireLogin, aiRateLimit("resume-feedback"), async (req, res) => {
    try {
        const { user, profile, error } = findJobSeeker(req);

        if (error) {
            return res.status(error.status).json({ message: error.message });
        }

        const body = req.body || {};
        const resume = chooseResume(profile, body.resumeId);

        if (!resume) {
            if (isGiven(body.resumeId)) {
                return res.status(404).json({ message: "Resume not found." });
            }
            return res.status(400).json({ message: "Please upload your resume before asking for AI feedback." });
        }

        let job = null;
        if (isGiven(body.jobId)) {
            job = typeof body.jobId === "string" ? readData("jobs").find((item) => item.id === body.jobId) : null;

            if (!job || job.status !== "open") {
                return res.status(404).json({ message: "Job posting not found." });
            }
        }

        const file = readResumeFile(resume.id);

        if (!file) {
            return res.status(400).json({
                message: "We could not find your resume file. Please upload it again.",
            });
        }

        let text;
        try {
            text = await extractResumeText(file, resume.id);
        } catch (extractError) {
            if (extractError instanceof ResumeTextError) {
                return res.status(400).json({ message: extractError.message });
            }
            throw extractError;
        }

        let feedback;
        try {
            feedback = await getResumeFeedback(text, job);
        } catch (aiError) {
            if (aiError instanceof AiServiceError) {
                console.error("AI resume feedback failed:", aiError.code, aiError.message);
                const answer = AI_ERRORS[aiError.code] || DEFAULT_AI_ERROR;
                return res.status(answer.status).json({ message: answer.message });
            }
            throw aiError;
        }

        const record = {
            userId: user.id,
            resumeId: resume.id,
            resumeName: resume.fileName || "",
            jobId: job ? job.id : null,
            jobTitle: job ? job.title : "",
            promptVersion: PROMPT_VERSION,
            generatedAt: new Date().toISOString(),
            feedback,
        };

        try {
            saveFeedback(record);
        } catch (saveError) {
            console.error("Could not save resume feedback:", saveError.message);
        }

        return res.json(publicFeedback(record, resume));
    } catch (error) {
        console.error("Could not create resume feedback:", error.message);
        return res.status(500).json({ message: "Could not create your resume feedback." });
    }
});

module.exports = router;