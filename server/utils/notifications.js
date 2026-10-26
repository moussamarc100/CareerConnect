const { randomUUID } = require("crypto");
const { readData, writeData } = require("./database");

const DAY_MS = 24 * 60 * 60 * 1000;

// A saved job gets a reminder when its deadline is this many days away (or closer).
const DEADLINE_REMINDER_DAYS = 3;

// "2026-10-26" style date, the same format used for job deadlines.
function toDateString(date) {
    return date.toISOString().slice(0, 10);
}

// Whole days from today until the deadline (0 = today, negative = already passed).
function daysUntil(deadline, today) {
    return Math.round((Date.parse(deadline) - Date.parse(toDateString(today))) / DAY_MS);
}

// True if the user has an active (not withdrawn) application for this job.
function hasApplied(applications, userId, jobId) {
    return applications.some(
        (item) => item.userId === userId && item.jobId === jobId && item.status !== "Withdrawn"
    );
}

// Adds a notification to the list unless one with the same key already exists.
// Returns true if a new notification was added.
function addNotification(notifications, { userId, type, message, key = null, jobId = null, applicationId = null }) {
    if (key && notifications.some((item) => item.key === key)) {
        return false;
    }

    notifications.push({
        id: randomUUID(),
        userId,
        type,
        message,
        key,
        jobId,
        applicationId,
        read: false,
        createdAt: new Date().toISOString(),
    });
    return true;
}

// Creates one reminder per saved, unapplied job whose deadline is 3 days away or less.
// The key "deadline:<user>:<job>" makes sure the same reminder is never created twice.
// Runs when the server starts, when a job is saved and whenever notifications are fetched.
function checkDeadlines(today = new Date()) {
    const savedJobs = readData("savedJobs");
    if (savedJobs.length === 0) {
        return 0;
    }

    const jobsById = new Map(readData("jobs").map((job) => [job.id, job]));
    const applications = readData("applications");
    const notifications = readData("notifications");
    let created = 0;

    for (const saved of savedJobs) {
        const job = jobsById.get(saved.jobId);
        if (!job || job.status !== "open" || !job.deadline) {
            continue;
        }
        if (hasApplied(applications, saved.userId, job.id)) {
            continue;
        }

        const days = daysUntil(job.deadline, today);
        if (Number.isNaN(days) || days < 0 || days > DEADLINE_REMINDER_DAYS) {
            continue;
        }

        const when = days === 0 ? "today" : `in ${days} day${days === 1 ? "" : "s"}`;
        const added = addNotification(notifications, {
            userId: saved.userId,
            type: "deadline",
            key: `deadline:${saved.userId}:${job.id}`,
            jobId: job.id,
            message: `The deadline for "${job.title}" at ${job.company} is ${when} (${job.deadline}). You haven't applied yet.`,
        });
        if (added) {
            created += 1;
        }
    }

    if (created > 0) {
        writeData("notifications", notifications);
    }
    return created;
}

// Tells the job seeker that a recruiter changed the status of their application.
function notifyStatusChange(application, job, status) {
    const notifications = readData("notifications");
    const jobName = job ? `"${job.title}" at ${job.company}` : "a job";

    addNotification(notifications, {
        userId: application.userId,
        type: "status",
        jobId: application.jobId,
        applicationId: application.id,
        message: `Your application for ${jobName} is now: ${status}.`,
    });

    writeData("notifications", notifications);
}

module.exports = {
    DEADLINE_REMINDER_DAYS,
    daysUntil,
    hasApplied,
    addNotification,
    checkDeadlines,
    notifyStatusChange,
};
