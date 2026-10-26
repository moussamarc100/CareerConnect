const express = require("express");
const { readData, writeData } = require("../utils/database");
const requireLogin = require("../middleware/requireLogin");
const {
    validateProfileUpdate,
    USER_FIELDS,
} = require("../utils/profileValidation");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

// Uploaded resumes are saved here; the profile only stores the file name.
const RESUME_DIR = path.join(__dirname, "..", "uploads", "resumes");
fs.mkdirSync(RESUME_DIR, { recursive: true });

const ALLOWED_RESUME_EXTENSIONS = [".pdf", ".doc", ".docx"];

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();
        callback(null, ALLOWED_RESUME_EXTENSIONS.includes(extension));
    },
});

// Reads the "resume" file from the form; answers 400 if the upload itself fails.
function receiveResume(req, res, next) {
    upload.single("resume")(req, res, (error) => {
        if (error) {
            const message =
                error.code === "LIMIT_FILE_SIZE"
                    ? "The resume must be 5MB or less."
                    : "Could not read the uploaded resume.";
            return res.status(400).json({ message });
        }
        next();
    });
}

const router = express.Router();

// Builds what the frontend receives: account info + profile info.
// passwordHash is never included.
function buildProfile(user, profile) {
    const { userId, ...profileFields } = profile || {};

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
        const resumeId = `resume-${user.id}-${Date.now()}${extension}`;
        fs.writeFileSync(path.join(RESUME_DIR, resumeId), req.file.buffer);

        // Remove the previous resume file, if any.
        if (currentProfile.resumeId) {
            fs.unlink(path.join(RESUME_DIR, path.basename(currentProfile.resumeId)), () => {});
        }

        const updatedProfile = {
            ...currentProfile,
            userId: user.id,
            resumeId,
            resumeName: req.file.originalname,
            updatedAt: new Date().toISOString(),
        };

        if (profileIndex === -1) {
            profiles.push(updatedProfile);
        } else {
            profiles[profileIndex] = updatedProfile;
        }
        writeData("profiles", profiles);

        return res.json({
            message: "Resume uploaded successfully.",
            resumeName: updatedProfile.resumeName,
        });
    } catch (error) {
        console.error("Could not save resume:", error.message);
        return res.status(500).json({ message: "Could not save your resume." });
    }
});

module.exports = router;