const express = require("express");
const { readData } = require("../utils/database");
const requireLogin = require("../middleware/requireLogin");

const router = express.Router();

// Case-insensitive "contains" check.
function contains(text, search) {
    return String(text || "").toLowerCase().includes(search.toLowerCase());
}

// GET /api/jobs?keyword=&location=&type=&minSalary= -> open jobs matching every filter given
router.get("/", requireLogin, (req, res) => {
    try {
        const keyword = String(req.query.keyword || "").trim();
        const location = String(req.query.location || "").trim();
        const type = String(req.query.type || "").trim();
        const minSalaryText = String(req.query.minSalary || "").trim();

        let minSalary = null;
        if (minSalaryText !== "") {
            minSalary = Number(minSalaryText);
            if (Number.isNaN(minSalary)) {
                return res.status(400).json({ message: "minSalary must be a number." });
            }
        }

        const jobs = readData("jobs").filter((job) => {
            if (job.status !== "open") {
                return false;
            }
            if (keyword && !contains(job.title, keyword) && !contains(job.description, keyword)) {
                return false;
            }
            if (location && !contains(job.location, location)) {
                return false;
            }
            if (type && String(job.type || "").toLowerCase() !== type.toLowerCase()) {
                return false;
            }
            if (minSalary !== null && !(job.salaryRange && job.salaryRange.max >= minSalary)) {
                return false;
            }
            return true;
        });

        return res.json({ jobs });
    } catch (error) {
        console.error("Could not load jobs:", error.message);
        return res.status(500).json({ message: "Could not load job postings." });
    }
});

module.exports = router;