const express = require("express");
const path = require("path");
const { randomBytes } = require("crypto");
const { readData, writeData } = require("../utils/database");
const requireLogin = require("../middleware/requireLogin");
const { receiveResume } = require("../utils/resumeUpload");
const { saveResumeFile, removeResumeIfUnused, sendResumeFile } = require("../utils/resumeStorage");
const { deleteFeedbackForResume } = require("../utils/feedbackStore");
const {
    MAX_RESUMES,
    getResumes,
    findResume,
    withResumes,
    cleanLabel,
    labelIsTaken,
    publicResume,
} = require("../utils/resumes");

// US-33: a job seeker keeps several named resumes and marks one as primary.
const router = express.Router();

// Every route needs a logged-in job seeker. The profile is attached for the handlers.
function requireJobSeeker(req, res, next) {
    try {
        const user = readData("users").find((account) => account.id === req.session.userId);

        if (!user) {
            return res.status(404).json({ message: "Account not found." });
        }
        if (user.role !== "employee") {
            return res.status(403).json({ message: "Only job seekers have resumes." });
        }

        req.user = user;
        next();
    } catch (error) {
        console.error("Could not check the account:", error.message);
        return res.status(500).json({ message: "Could not load your resumes." });
    }
}

// Saves the new list in the profile (creating the profile if the user never had one).
function saveResumes(userId, resumes) {
    const profiles = readData("profiles");
    const index = profiles.findIndex((entry) => entry.userId === userId);
    const current = index === -1 ? { userId } : profiles[index];
    const updated = withResumes(current, resumes);

    if (index === -1) {
        profiles.push(updated);
    } else {
        profiles[index] = updated;
    }
    writeData("profiles", profiles);
    return updated;
}

function currentProfile(userId) {
    return readData("profiles").find((entry) => entry.userId === userId) || { userId };
}

// GET /api/profile/resumes -> all of the user's resumes
router.get("/", requireLogin, requireJobSeeker, (req, res) => {
    try {
        const resumes = getResumes(currentProfile(req.user.id)).map(publicResume);
        return res.json({ resumes, max: MAX_RESUMES });
    } catch (error) {
        console.error("Could not load resumes:", error.message);
        return res.status(500).json({ message: "Could not load your resumes." });
    }
});

// POST /api/profile/resumes -> add a resume (form fields: resume = file, label = name)
router.post("/", requireLogin, requireJobSeeker, receiveResume, (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "Please choose a PDF, DOC or DOCX file (5MB max)." });
        }

        const profile = currentProfile(req.user.id);
        const resumes = getResumes(profile);

        if (resumes.length >= MAX_RESUMES) {
            return res.status(400).json({
                message: `You can keep up to ${MAX_RESUMES} resumes. Delete one before adding another.`,
            });
        }

        const cleaned = cleanLabel(req.body && req.body.label, req.file.originalname);
        if (cleaned.error) {
            return res.status(400).json({ message: cleaned.error });
        }
        if (labelIsTaken(resumes, cleaned.label)) {
            return res.status(409).json({ message: "You already have a resume with this name." });
        }

        const extension = path.extname(req.file.originalname).toLowerCase();
        const id = `resume-${req.user.id}-${Date.now()}-${randomBytes(3).toString("hex")}${extension}`;
        saveResumeFile(id, req.file.buffer);

        const resume = {
            id,
            label: cleaned.label,
            fileName: req.file.originalname,
            uploadedAt: new Date().toISOString(),
            // The first resume becomes the primary one automatically.
            isPrimary: resumes.length === 0,
        };
        const updated = saveResumes(req.user.id, [...resumes, resume]);

        return res.status(201).json({
            message: "Resume added.",
            resume: publicResume(findResume(updated, id)),
            resumes: getResumes(updated).map(publicResume),
        });
    } catch (error) {
        console.error("Could not add resume:", error.message);
        return res.status(500).json({ message: "Could not save your resume." });
    }
});

// PATCH /api/profile/resumes/:id -> rename a resume
router.patch("/:id", requireLogin, requireJobSeeker, (req, res) => {
    try {
        const resumes = getResumes(currentProfile(req.user.id));
        const resume = resumes.find((item) => item.id === req.params.id);

        if (!resume) {
            return res.status(404).json({ message: "Resume not found." });
        }

        const rawLabel = req.body && req.body.label;
        if (typeof rawLabel !== "string" || rawLabel.trim() === "") {
            return res.status(400).json({ message: "The resume name cannot be empty." });
        }

        const cleaned = cleanLabel(rawLabel, resume.fileName);
        if (cleaned.error) {
            return res.status(400).json({ message: cleaned.error });
        }
        if (labelIsTaken(resumes, cleaned.label, resume.id)) {
            return res.status(409).json({ message: "You already have a resume with this name." });
        }

        const updated = saveResumes(
            req.user.id,
            resumes.map((item) => (item.id === resume.id ? { ...item, label: cleaned.label } : item))
        );
        return res.json({ message: "Resume renamed.", resumes: getResumes(updated).map(publicResume) });
    } catch (error) {
        console.error("Could not rename resume:", error.message);
        return res.status(500).json({ message: "Could not rename your resume." });
    }
});

// PATCH /api/profile/resumes/:id/primary -> make this the primary resume
router.patch("/:id/primary", requireLogin, requireJobSeeker, (req, res) => {
    try {
        const resumes = getResumes(currentProfile(req.user.id));

        if (!resumes.some((item) => item.id === req.params.id)) {
            return res.status(404).json({ message: "Resume not found." });
        }

        const updated = saveResumes(
            req.user.id,
            resumes.map((item) => ({ ...item, isPrimary: item.id === req.params.id }))
        );
        return res.json({ message: "Primary resume updated.", resumes: getResumes(updated).map(publicResume) });
    } catch (error) {
        console.error("Could not set primary resume:", error.message);
        return res.status(500).json({ message: "Could not update your primary resume." });
    }
});

// GET /api/profile/resumes/:id/file -> open one of the user's own resumes
router.get("/:id/file", requireLogin, requireJobSeeker, (req, res) => {
    try {
        const resume = findResume(currentProfile(req.user.id), req.params.id);

        if (!resume) {
            return res.status(404).json({ message: "Resume not found." });
        }
        return sendResumeFile(res, resume.id, resume.fileName);
    } catch (error) {
        console.error("Could not open resume:", error.message);
        return res.status(500).json({ message: "Could not open your resume." });
    }
});

// DELETE /api/profile/resumes/:id -> delete a resume (a primary one passes the role to the newest left)
router.delete("/:id", requireLogin, requireJobSeeker, (req, res) => {
    try {
        const resumes = getResumes(currentProfile(req.user.id));
        const resume = resumes.find((item) => item.id === req.params.id);

        if (!resume) {
            return res.status(404).json({ message: "Resume not found." });
        }

        let remaining = resumes.filter((item) => item.id !== resume.id);
        if (resume.isPrimary && remaining.length > 0) {
            const newest = remaining.reduce((a, b) => (String(b.uploadedAt) > String(a.uploadedAt) ? b : a));
            remaining = remaining.map((item) => ({ ...item, isPrimary: item.id === newest.id }));
        }

        const updated = saveResumes(req.user.id, remaining);
        deleteFeedbackForResume(req.user.id, resume.id);
        // The file stays if a submitted application still points to it.
        removeResumeIfUnused(resume.id, readData("applications"));

        return res.json({ message: "Resume deleted.", resumes: getResumes(updated).map(publicResume) });
    } catch (error) {
        console.error("Could not delete resume:", error.message);
        return res.status(500).json({ message: "Could not delete your resume." });
    }
});

module.exports = router;
