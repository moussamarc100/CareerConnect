const express = require("express");
const session = require("express-session");
const { randomBytes } = require("crypto");

const app = express();
const PORT = 3000;

// Let the server read JSON sent by the frontend.
app.use(express.json());

app.use(
    session({
        secret: randomBytes(32).toString("hex"),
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

// View and edit the logged-in user's profile.
const profileRoutes = require("./routes/profile");
app.use("/api/profile", profileRoutes);

// Search and filter job postings.
const jobRoutes = require("./routes/jobs");
app.use("/api/jobs", jobRoutes);

// A job seeker's application history (joined with the job postings).
const applicationRoutes = require("./routes/applications");
app.use("/api/applications", applicationRoutes);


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
});