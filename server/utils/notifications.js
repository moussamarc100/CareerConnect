const { randomUUID } = require("crypto");
const { readData, writeData } = require("./database");

const DAY_MS = 24 * 60 * 60 * 1000;

// A saved job gets a reminder when its deadline is this many days away (or closer).
const DEADLINE_REMINDER_DAYS = 3;

// An application still "Applied" after this many days gets a follow-up reminder (US-12).
const FOLLOW_UP_DAYS = 14;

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
function addNotification(
    notifications,
    { userId, type, message, key = null, jobId = null, applicationId = null, interviewAt = null }
) {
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
        // Only interview notifications carry a date (the page shows it in the user's local time).
        ...(interviewAt ? { interviewAt } : {}),
        read: false,
        createdAt: new Date().toISOString(),
    });
    return true;
}

// Creates one reminder per saved, unapplied job whose deadline is 3 days away or less.
// The key "deadline:<user>:<job>" makes sure the same reminder is never created twice.
// Runs every hour through the reminder scheduler, when a job is saved and whenever notifications are fetched.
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
        // No reminder once the user has applied, including an application they later withdrew (US#08-SP4 AT5).
        if (applications.some((item) => item.userId === saved.userId && item.jobId === job.id)) {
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

// Creates one follow-up reminder per application that is still "Applied" 14 days after appliedAt,
// and removes reminders whose application status has changed since (US-12).
// The key "follow-up:<application>" makes sure each application gets only one reminder.
function checkFollowUps(today = new Date()) {
    const applications = readData("applications");
    const applicationsById = new Map(applications.map((item) => [item.id, item]));
    const jobsById = new Map(readData("jobs").map((job) => [job.id, job]));
    const allNotifications = readData("notifications");

    // 1. The reminder disappears once the status is no longer "Applied".
    const notifications = allNotifications.filter((item) => {
        if (item.type !== "follow-up") {
            return true;
        }
        const application = applicationsById.get(item.applicationId);
        return Boolean(application) && application.status === "Applied";
    });
    let changed = notifications.length !== allNotifications.length;
    let created = 0;

    // 2. Add a reminder for applications waiting 14 days or more.
    for (const application of applications) {
        if (application.status !== "Applied" || !application.appliedAt) {
            continue;
        }

        const daysWaiting = Math.floor((today - new Date(application.appliedAt)) / DAY_MS);
        if (Number.isNaN(daysWaiting) || daysWaiting < FOLLOW_UP_DAYS) {
            continue;
        }

        // A closed or archived posting gets no follow-up reminder (US#08-SP4 AT5).
        const job = jobsById.get(application.jobId);
        if (job && job.status !== "open") {
            continue;
        }

        const jobName = job ? `"${job.title}" at ${job.company}` : "a job";
        const added = addNotification(notifications, {
            userId: application.userId,
            type: "follow-up",
            key: `follow-up:${application.id}`,
            jobId: application.jobId,
            applicationId: application.id,
            message: `You applied to ${jobName} ${daysWaiting} days ago and haven't heard back. Consider following up with the recruiter.`,
        });
        if (added) {
            changed = true;
            created += 1;
        }
    }

    if (changed) {
        writeData("notifications", notifications);
    }
    return created;
}

// Tells the job seeker that a recruiter changed the status of their application.
function notifyStatusChange(application, job, status) {
    // The status is no longer "Applied", so its follow-up reminder goes away (US-12).
    const notifications = readData("notifications").filter(
        (item) => !(item.type === "follow-up" && item.applicationId === application.id)
    );
    const jobName = job ? `"${job.title}" at ${job.company}` : "a job";

    // US-28: an interview invitation gets its own type and message so the bell can highlight it.
    // It replaces the generic "status" notification, so each change creates exactly one notification.
    const isInterview = status === "Interview";
    addNotification(notifications, {
        userId: application.userId,
        type: isInterview ? "interview" : "status",
        jobId: application.jobId,
        applicationId: application.id,
        message: isInterview
            ? `Interview invitation: your application for ${jobName} has moved to Interview. Watch for next steps from the recruiter.`
            : `Your application for ${jobName} is now: ${status}.`,
    });

    writeData("notifications", notifications);
}

// Notify only the owner of the posting, once per submitted application.
function notifyNewApplication(application, job, applicant) {
    const notifications = readData("notifications");
    const added = addNotification(notifications, {
        userId: job.recruiterId,
        type: "new-application",
        key: `new-application:${application.id}`,
        jobId: job.id,
        applicationId: application.id,
        message: `${applicant.fullName || "A job seeker"} applied to "${job.title}".`,
    });
    if (added) writeData("notifications", notifications);
}

// An interview within this many hours of "now" gets a reminder (US-32).
const INTERVIEW_REMINDER_HOURS = 24;
const HOUR_MS = 60 * 60 * 1000;

function jobLabel(job) {
    return job ? `"${job.title}" at ${job.company}` : "a job";
}

// Tells the job seeker about a new (or changed) interview. This is the ONLY notification
// for that change, so there is no extra generic "status" notification next to it (US-32).
function notifyInterviewScheduled(application, job, interview, { rescheduled = false } = {}) {
    // The application is no longer just "Applied", so its follow-up reminder goes away (US-12).
    const notifications = readData("notifications").filter(
        (item) => !(item.type === "follow-up" && item.applicationId === application.id)
    );

    addNotification(notifications, {
        userId: application.userId,
        type: "interview",
        jobId: application.jobId,
        applicationId: application.id,
        interviewAt: interview.scheduledAt,
        message: rescheduled
            ? `Your interview for ${jobLabel(job)} was rescheduled. Please check the new time and answer the invitation.`
            : `You are invited to an interview for ${jobLabel(job)}. Open the details and let the recruiter know if you can attend.`,
    });

    writeData("notifications", notifications);
}

// Tells the recruiter who owns the posting how the candidate answered.
function notifyInterviewResponse(application, job, applicant, response) {
    const notifications = readData("notifications");
    const name = (applicant && applicant.fullName) || "A job seeker";

    addNotification(notifications, {
        userId: job.recruiterId,
        type: "interview-response",
        jobId: job.id,
        applicationId: application.id,
        interviewAt: application.interview && application.interview.scheduledAt,
        message: `${name} ${response} the interview for "${job.title}".`,
    });

    writeData("notifications", notifications);
}

// One reminder per interview that starts within the next 24 hours, for candidates who have not declined.
// The key includes the interview time, so a rescheduled interview gets its own reminder.
// Runs every hour through the reminder scheduler and whenever notifications are fetched.
function checkInterviewReminders(now = new Date()) {
    const applications = readData("applications").filter(
        (item) => item.interview && item.status === "Interview"
    );
    if (applications.length === 0) {
        return 0;
    }

    const jobsById = new Map(readData("jobs").map((job) => [job.id, job]));
    const notifications = readData("notifications");
    let created = 0;

    for (const application of applications) {
        const startsAt = Date.parse(application.interview.scheduledAt);
        const hoursLeft = (startsAt - now.getTime()) / HOUR_MS;

        if (Number.isNaN(hoursLeft) || hoursLeft <= 0 || hoursLeft > INTERVIEW_REMINDER_HOURS) {
            continue;
        }
        if (application.interview.response === "declined") {
            continue;
        }

        const added = addNotification(notifications, {
            userId: application.userId,
            type: "interview-reminder",
            key: `interview-reminder:${application.id}:${application.interview.scheduledAt}`,
            jobId: application.jobId,
            applicationId: application.id,
            interviewAt: application.interview.scheduledAt,
            message: `Reminder: your interview for ${jobLabel(jobsById.get(application.jobId))} is coming up soon.`,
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

module.exports = {
    INTERVIEW_REMINDER_HOURS,
    notifyInterviewScheduled,
    notifyInterviewResponse,
    checkInterviewReminders,
    DEADLINE_REMINDER_DAYS,
    FOLLOW_UP_DAYS,
    daysUntil,
    hasApplied,
    addNotification,
    checkDeadlines,
    checkFollowUps,
    notifyStatusChange,
    notifyNewApplication,
};
