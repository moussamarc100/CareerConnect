// Saving, finding and removing uploaded resume files.
// RESUME_DIR can be overridden with an environment variable (the tests use this
// so they never touch real uploads).
const fs = require("fs");
const path = require("path");

const RESUME_DIR =
    process.env.RESUME_DIR || path.join(__dirname, "..", "uploads", "resumes");
fs.mkdirSync(RESUME_DIR, { recursive: true });

// path.basename blocks "../" tricks: only a plain file name is ever used.
function resumePath(resumeId) {
    return path.join(RESUME_DIR, path.basename(String(resumeId)));
}

function saveResumeFile(resumeId, buffer) {
    fs.writeFileSync(resumePath(resumeId), buffer);
}

function readResumeFile(resumeId) {
    try {
        return fs.readFileSync(resumePath(resumeId));
    } catch (error) {
        return null;
    }
}

// A resume file that a submitted application points to is kept, so recruiters can
// still open it after the job seeker replaces or deletes the profile resume.
function removeResumeIfUnused(resumeId, applications) {
    if (!resumeId) {
        return;
    }
    if (applications.some((application) => application.resumeId === resumeId)) {
        return;
    }
    fs.unlink(resumePath(resumeId), () => {});
}

// Sends the resume file to the browser (opens in a tab for PDFs).
function sendResumeFile(res, resumeId, resumeName) {
    const file = resumePath(resumeId);

    if (!fs.existsSync(file)) {
        return res.status(404).json({ message: "The resume file could not be found." });
    }

    const safeName = String(resumeName || "resume").replace(/[^\w.\- ]/g, "_");
    res.setHeader("Content-Disposition", `inline; filename="${safeName}"`);
    res.setHeader("X-Content-Type-Options", "nosniff");
    return res.sendFile(file);
}

module.exports = { RESUME_DIR, saveResumeFile, readResumeFile, removeResumeIfUnused, sendResumeFile };
