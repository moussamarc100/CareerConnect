const express = require("express");
const fs = require("fs");
const path = require("path");
const { readData, writeData } = require("../utils/database");
const requireLogin = require("../middleware/requireLogin");

const router = express.Router();

// PDF files are saved in server/uploads. Only their details go in profiles.json.
const UPLOAD_DIR = path.join(__dirname, "..", "uploads");

// Read the uploaded PDF as raw bytes (max 5 MB).
const readPdf = express.raw({ type: "application/pdf", limit: "5mb" });

// POST /api/profile/resume -> upload (or replace) the logged-in user's resume
router.post("/", requireLogin, readPdf, (req, res) => {
    const users = readData("users");
    const user = users.find((account) => account.id === req.session.userId);

    if (!user || user.role !== "employee") {
        return res.status(403).json({ message: "Only job seekers can upload a resume." });
    }

    // A real PDF always starts with "%PDF".
    if (!Buffer.isBuffer(req.body) || req.body.toString("utf8", 0, 4) !== "%PDF") {
        return res.status(400).json({ message: "Please upload a PDF file." });
    }

    // One file per user: uploading again replaces the old one.
    const fileName = `${user.id}.pdf`;
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    fs.writeFileSync(path.join(UPLOAD_DIR, fileName), req.body);

    // Save the file details in profiles.json.
    const profiles = readData("profiles");
    let profile = profiles.find((entry) => entry.userId === user.id);

    if (!profile) {
        profile = { userId: user.id };
        profiles.push(profile);
    }

    profile.resume = {
        fileName,
        originalName: decodeURIComponent(req.headers["x-file-name"] || "resume.pdf"),
        uploadedAt: new Date().toISOString(),
    };
    writeData("profiles", profiles);

    return res.status(201).json({ message: "Resume uploaded successfully.", resume: profile.resume });
});

// GET /api/profile/resume -> view the logged-in user's resume
router.get("/", requireLogin, (req, res) => {
    const filePath = path.join(UPLOAD_DIR, `${req.session.userId}.pdf`);

    if (!fs.existsSync(filePath)) {
        return res.status(404).json({ message: "No resume uploaded yet." });
    }

    return res.sendFile(filePath);
});

module.exports = router;