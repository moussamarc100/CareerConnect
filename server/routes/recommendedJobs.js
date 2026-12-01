const express = require("express");
const { readData } = require("../utils/database");
const requireLogin = require("../middleware/requireLogin");
const { readResumeFile } = require("../utils/resumeStorage");
const { extractResumeText } = require("../utils/resumeText");
const { getPrimaryResume } = require("../utils/resumes");
const { getRecommendations, isProfileEmpty, RateLimitError } = require("../utils/jobMatching");

const router = express.Router();

router.get("/", requireLogin, async (req, res) => {
    try {
        const user = readData("users").find((account) => account.id === req.session.userId);

        if (!user) {
            return res.status(404).json({ message: "Account not found." });
        }

        if (user.role !== "employee") {
            return res.status(403).json({ message: "Only job seekers can get recommended jobs." });
        }

        const profile = readData("profiles").find((entry) => entry.userId === user.id) || null;
        const resume = getPrimaryResume(profile);

        let resumeText = "";
        if (resume) {
            const file = readResumeFile(resume.id);
            if (file) {
                try {
                    resumeText = await extractResumeText(file, resume.id);
                } catch (error) {
                    resumeText = "";
                }
            }
        }

        if (resumeText === "" && isProfileEmpty(profile)) {
            return res.status(400).json({
                message: "Please upload your resume or complete your profile to get recommended jobs.",
            });
        }

        const result = await getRecommendations({
            userId: user.id,
            profile,
            resumeText,
            resumeId: resume ? resume.id : "",
            jobs: readData("jobs"),
            applications: readData("applications"),
            refresh: req.query.refresh === "1",
        });

        return res.json(result);
    } catch (error) {
        if (error instanceof RateLimitError) {
            return res.status(429).json({ message: error.message });
        }
        console.error("Could not create recommended jobs:", error.message);
        return res.status(500).json({ message: "Could not load recommended jobs." });
    }
});

module.exports = router;