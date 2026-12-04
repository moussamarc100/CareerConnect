const path = require("path");

try {
    process.loadEnvFile(path.join(__dirname, ".env"));
} catch (error) {
}

const express = require("express");
const session = require("express-session");
const FileStore = require("session-file-store")(session);

const { checkDeadlines, checkFollowUps } = require("./utils/notifications");

const app = express();
const PORT = 3000;

// Let the server read JSON sent by the frontend.
app.use(express.json());

// The secret comes from server/.env. The fallback is for local development only.
const DEV_SESSION_SECRET = "careerconnect-dev-only-secret-do-not-use-in-production";
if (!process.env.SESSION_SECRET) {
    console.warn("SESSION_SECRET is not set: using the development secret. Set it in server/.env.");
}

// Sessions are saved in server/sessions/, so users stay logged in after a restart.
app.use(
    session({
        store: new FileStore({
            path: path.join(__dirname, "sessions"),
            ttl: 60 * 60,
            retries: 0,
            logFn: () => {},
        }),
        secret: process.env.SESSION_SECRET || DEV_SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            sameSite: "lax",
            maxAge: 60 * 60 * 1000,
        },
    })
);

const authRoutes = require("./routes/auth");
app.use("/api/auth", authRoutes);

const resumeFeedbackRoutes = require("./routes/resumeFeedback");
app.use("/api/profile/resume/feedback", resumeFeedbackRoutes);

// Several named resumes with a primary one (US-33).
const resumesRoutes = require("./routes/resumes");
app.use("/api/profile/resumes", resumesRoutes);

// View and edit the logged-in user's profile.
const profileRoutes = require("./routes/profile");
app.use("/api/profile", profileRoutes);

const recommendedJobRoutes = require("./routes/recommendedJobs");
app.use("/api/jobs/recommended", recommendedJobRoutes);

// Search and filter job postings.
const jobRoutes = require("./routes/jobs");
app.use("/api/jobs", jobRoutes);

// Schedule interviews, answer invitations, calendar files (US-32). Mounted first so its paths win.
const interviewRoutes = require("./routes/interviews");
app.use("/api/applications", interviewRoutes);

// A job seeker's application history (joined with the job postings).
const applicationRoutes = require("./routes/applications");
app.use("/api/applications", applicationRoutes);

// Save / unsave jobs for later (US-09).
const savedJobRoutes = require("./routes/savedJobs");
app.use("/api/saved-jobs", savedJobRoutes);

// Deadline reminders and application status updates (US-09).
const notificationRoutes = require("./routes/notifications");
app.use("/api/notifications", notificationRoutes);


// Check whether the backend is running.
app.get("/api/health", (req, res) => {
    res.json({ message: "CareerConnect backend is running" });
});

// Start accepting requests.
app.listen(PORT, (error) => {
    if (error) {
        throw error;
    }
    console.log(`Server running at http://localhost:${PORT}`);

    // Create any reminders that became due while the server was off.
    try {
        checkDeadlines();
        checkFollowUps();
    } catch (checkError) {
        console.error("Could not check reminders:", checkError.message);
    }
});
