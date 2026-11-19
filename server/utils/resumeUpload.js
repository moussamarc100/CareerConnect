// Reads one uploaded resume file from a form (shared by the profile and resumes routes).
const path = require("path");
const multer = require("multer");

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

module.exports = { ALLOWED_RESUME_EXTENSIONS, receiveResume };
