const express = require("express");
const { readData } = require("../utils/database");
const requireLogin = require("../middleware/requireLogin");
const { readResumeFile } = require("../utils/resumeStorage");
const { extractResumeText, ResumeTextError } = require("../utils/resumeText");
const { getResumeFeedback, PROMPT_VERSION } = require("../utils/resumeFeedback");
const { AiServiceError } = require("../utils/aiClient");
const { findResume, getPrimaryResume } = require("../utils/resumes");

const router = express.Router();

const AI_ERRORS = {
    not_configured: { status: 503, message: "AI feedback is not available right now. Please try again later." },
    timeout: { status: 504, message: "The AI service took too long to answer. Please try again." },
};

const DEFAULT_AI_ERROR = {
    status: 502,
    message: "The AI service could not give feedback right now. Please try again in a moment.",
};

router.post("/", requireLogin, async (req, res) => {
    try {
        const user = readData("users").find((account) => account.id === req.session.userId);

        if (!user) {
            return res.status(404).json({ message: "Account not found." });
        }

        if (user.role !== "employee") {
            return res.status(403).json({ message: "Only job seekers can get resume feedback." });
        }

        const profile = readData("profiles").find((entry) => entry.userId === user.id);

        // US-33: the body may name one of the user's own resumes. Without it, the primary one is used.
        const requestedId = req.body && req.body.resumeId;
        let resume;

        if (requestedId !== undefined && requestedId !== null && requestedId !== "") {
            resume = typeof requestedId === "string" ? findResume(profile, requestedId) : null;
            if (!resume) {
                return res.status(404).json({ message: "Resume not found." });
            }
        } else {
            resume = getPrimaryResume(profile);
        }

        if (!resume) {
            return res.status(400).json({ message: "Please upload your resume before asking for AI feedback." });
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
        } catch (error) {
            if (error instanceof ResumeTextError) {
                return res.status(400).json({ message: error.message });
            }
            throw error;
        }

        let feedback;
        try {
            feedback = await getResumeFeedback(text);
        } catch (error) {
            if (error instanceof AiServiceError) {
                console.error("AI resume feedback failed:", error.code, error.message);
                const answer = AI_ERRORS[error.code] || DEFAULT_AI_ERROR;
                return res.status(answer.status).json({ message: answer.message });
            }
            throw error;
        }

        return res.json({
            aiGenerated: true,
            promptVersion: PROMPT_VERSION,
            generatedAt: new Date().toISOString(),
            resumeId: resume.id,
            resumeLabel: resume.label,
            resumeName: resume.fileName || "",
            feedback,
        });
    } catch (error) {
        console.error("Could not create resume feedback:", error.message);
        return res.status(500).json({ message: "Could not create your resume feedback." });
    }
});

module.exports = router;