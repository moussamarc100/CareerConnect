const express = require("express");
const { readData, writeData } = require("../utils/database");
const requireLogin = require("../middleware/requireLogin");
const {
    validateProfileUpdate,
    USER_FIELDS,
} = require("../utils/profileValidation");
const path = require("path");
const { randomBytes } = require("crypto");
const {
    saveResumeFile,
    removeResumeIfUnused,
    sendResumeFile,
} = require("../utils/resumeStorage");
const { receiveResume } = require("../utils/resumeUpload");
const { deleteFeedbackForResume } = require("../utils/feedbackStore");
const { getResumes, getPrimaryResume, withResumes, MAX_LABEL_LENGTH } = require("../utils/resumes");

// Uploaded resumes are saved on disk; the profile only stores their id and name.
// The list of named resumes is in routes/resumes.js (US-33). The routes below keep working
// on the PRIMARY resume, so older code and tests are unaffected.

const router = express.Router();

// Builds what the frontend receives: account info + profile info.
// passwordHash is never included.
function buildProfile(user, profile) {
    const profileFields = { ...(profile || {}) };
    delete profileFields.userId;

    return {
        ...profileFields,
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        ...(user.role === "employer" ? { companyName: user.companyName || "" } : {}),
    };
}

// GET /api/profile -> the logged-in user's profile
router.get("/", requireLogin, (req, res) => {
    try {
        const users = readData("users");
        const user = users.find((account) => account.id === req.session.userId);

        if (!user) {
            return res.status(404).json({ message: "Account not found." });
        }

        const profiles = readData("profiles");
        const profile = profiles.find((entry) => entry.userId === user.id);

        return res.json({ profile: buildProfile(user, profile) });
    } catch (error) {
        console.error("Could not load profile:", error.message);
        return res.status(500).json({ message: "Could not load your profile." });
    }
});

// PUT /api/profile -> validate and save changes to the logged-in user's profile
router.put("/", requireLogin, (req, res) => {
    try {
        const users = readData("users");
        const userIndex = users.findIndex(
            (account) => account.id === req.session.userId
        );

        if (userIndex === -1) {
            return res.status(404).json({ message: "Account not found." });
        }

        const user = users[userIndex];
        const profiles = readData("profiles");
        const profileIndex = profiles.findIndex((entry) => entry.userId === user.id);
        const currentProfile = profileIndex === -1 ? {} : profiles[profileIndex];

        const { errors, clean } = validateProfileUpdate(
            user.role,
            req.body,
            buildProfile(user, currentProfile)
        );

        if (Object.keys(errors).length > 0) {
            return res.status(400).json({
                message: "Please fix the highlighted fields.",
                errors,
            });
        }

        // Split the changes: name/company go to users.json, the rest to profiles.json.
        const userChanges = {};
        const profileChanges = {};

        for (const [field, value] of Object.entries(clean)) {
            if (USER_FIELDS.includes(field)) {
                userChanges[field] = value;
            } else {
                profileChanges[field] = value;
            }
        }

        const updatedProfile = {
            ...currentProfile,
            ...profileChanges,
            userId: user.id,
            updatedAt: new Date().toISOString(),
        };

        if (profileIndex === -1) {
            profiles.push(updatedProfile);
        } else {
            profiles[profileIndex] = updatedProfile;
        }
        writeData("profiles", profiles);

        if (Object.keys(userChanges).length > 0) {
            users[userIndex] = { ...user, ...userChanges };
            writeData("users", users);
        }

        return res.json({
            message: "Profile updated successfully.",
            profile: buildProfile(users[userIndex], updatedProfile),
        });
    } catch (error) {
        console.error("Could not save profile:", error.message);
        return res.status(500).json({ message: "Could not save your profile." });
    }
});
// POST /api/profile/resume -> save the job seeker's resume (replaces the previous one)
router.post("/resume", requireLogin, receiveResume, (req, res) => {
    try {
        const users = readData("users");
        const user = users.find((account) => account.id === req.session.userId);

        if (!user) {
            return res.status(404).json({ message: "Account not found." });
        }

        if (user.role !== "employee") {
            return res.status(403).json({ message: "Only job seekers can upload a resume." });
        }

        if (!req.file) {
            return res.status(400).json({
                message: "Please choose a PDF, DOC or DOCX file (5MB max).",
            });
        }

        const profiles = readData("profiles");
        const profileIndex = profiles.findIndex((entry) => entry.userId === user.id);
        const currentProfile = profileIndex === -1 ? {} : profiles[profileIndex];

        const extension = path.extname(req.file.originalname).toLowerCase();
        const resumeId = `resume-${user.id}-${Date.now()}-${randomBytes(3).toString("hex")}${extension}`;
        saveResumeFile(resumeId, req.file.buffer);

        // Uploading here replaces the primary resume (or creates it if there is none yet).
        const resumes = getResumes(currentProfile);
        const primary = getPrimaryResume(currentProfile);
        const replacement = {
            id: resumeId,
            label: primary
                ? primary.label
                : (path.basename(req.file.originalname, extension).slice(0, MAX_LABEL_LENGTH) || "Resume"),
            fileName: req.file.originalname,
            uploadedAt: new Date().toISOString(),
            isPrimary: true,
        };
        const nextList = primary
            ? resumes.map((item) => (item.id === primary.id ? replacement : item))
            : [...resumes, replacement];
        const updatedProfile = withResumes({ ...currentProfile, userId: user.id }, nextList);

        if (profileIndex === -1) {
            profiles.push(updatedProfile);
        } else {
            profiles[profileIndex] = updatedProfile;
        }
        writeData("profiles", profiles);

        // Replacing a resume removes the old file (unless an application uses it).
        removeResumeIfUnused(currentProfile.resumeId, readData("applications"));

        return res.json({
            message: "Resume uploaded successfully.",
            resumeName: updatedProfile.resumeName,
            resumeUploadedAt: updatedProfile.resumeUploadedAt,
        });
    } catch (error) {
        console.error("Could not save resume:", error.message);
        return res.status(500).json({ message: "Could not save your resume." });
    }
});

// GET /api/profile/resume -> the job seeker's own resume file
router.get("/resume", requireLogin, (req, res) => {
    try {
        const users = readData("users");
        const user = users.find((account) => account.id === req.session.userId);

        if (!user || user.role !== "employee") {
            return res.status(403).json({ message: "Only job seekers have a resume." });
        }

        const profile = readData("profiles").find((entry) => entry.userId === user.id);

        if (!profile || !profile.resumeId) {
            return res.status(404).json({ message: "You have not uploaded a resume yet." });
        }

        return sendResumeFile(res, profile.resumeId, profile.resumeName);
    } catch (error) {
        console.error("Could not load resume:", error.message);
        return res.status(500).json({ message: "Could not load your resume." });
    }
});

// DELETE /api/profile/resume -> remove the resume from the job seeker's profile
router.delete("/resume", requireLogin, (req, res) => {
    try {
        const users = readData("users");
        const user = users.find((account) => account.id === req.session.userId);

        if (!user) {
            return res.status(404).json({ message: "Account not found." });
        }

        if (user.role !== "employee") {
            return res.status(403).json({ message: "Only job seekers can delete a resume." });
        }

        const profiles = readData("profiles");
        const profileIndex = profiles.findIndex((entry) => entry.userId === user.id);

        if (profileIndex === -1 || !profiles[profileIndex].resumeId) {
            return res.status(404).json({ message: "You have no resume to delete." });
        }

        // Delete the primary resume; the newest remaining one (if any) becomes primary.
        const resumeId = profiles[profileIndex].resumeId;
        let remaining = getResumes(profiles[profileIndex]).filter((item) => item.id !== resumeId);
        if (remaining.length > 0) {
            const newest = remaining.reduce((a, b) => (String(b.uploadedAt) > String(a.uploadedAt) ? b : a));
            remaining = remaining.map((item) => ({ ...item, isPrimary: item.id === newest.id }));
        }
        profiles[profileIndex] = withResumes(profiles[profileIndex], remaining);
        writeData("profiles", profiles);
        deleteFeedbackForResume(user.id, resumeId);

        removeResumeIfUnused(resumeId, readData("applications"));

        return res.json({ message: "Resume deleted." });
    } catch (error) {
        console.error("Could not delete resume:", error.message);
        return res.status(500).json({ message: "Could not delete your resume." });
    }
});

module.exports = router;