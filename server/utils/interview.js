// Validation and formatting for interview invitations (US-32). Pure functions.

const MAX_LOCATION_LENGTH = 200;
const MAX_MESSAGE_LENGTH = 500;
const MIN_DURATION_MINUTES = 15;
const MAX_DURATION_MINUTES = 480;
const DEFAULT_DURATION_MINUTES = 60;

// Checks what the recruiter typed. Returns { interview } or { error }.
// `now` is a parameter so tests can use a fixed date.
function validateInterviewInput(body, now = new Date()) {
    const input = body || {};

    const scheduledAtRaw = typeof input.scheduledAt === "string" ? input.scheduledAt.trim() : "";
    const startsAt = scheduledAtRaw ? new Date(scheduledAtRaw) : null;
    if (!startsAt || Number.isNaN(startsAt.getTime())) {
        return { error: "Please choose a valid date and time for the interview." };
    }
    if (startsAt.getTime() <= now.getTime()) {
        return { error: "The interview must be in the future." };
    }

    const location = typeof input.location === "string" ? input.location.trim() : "";
    if (!location) {
        return { error: "Please add a location or a meeting link." };
    }
    if (location.length > MAX_LOCATION_LENGTH) {
        return { error: `The location must be ${MAX_LOCATION_LENGTH} characters or less.` };
    }

    const message = typeof input.message === "string" ? input.message.trim() : "";
    if (message.length > MAX_MESSAGE_LENGTH) {
        return { error: `The message must be ${MAX_MESSAGE_LENGTH} characters or less.` };
    }

    let durationMinutes = DEFAULT_DURATION_MINUTES;
    if (input.durationMinutes !== undefined && input.durationMinutes !== null && input.durationMinutes !== "") {
        durationMinutes = Number(input.durationMinutes);
        if (!Number.isInteger(durationMinutes)
            || durationMinutes < MIN_DURATION_MINUTES
            || durationMinutes > MAX_DURATION_MINUTES) {
            return {
                error: `The duration must be between ${MIN_DURATION_MINUTES} and ${MAX_DURATION_MINUTES} minutes.`,
            };
        }
    }

    return {
        interview: { scheduledAt: startsAt.toISOString(), durationMinutes, location, message },
    };
}

// What the frontend receives (the same shape for the recruiter and the job seeker).
function publicInterview(interview) {
    if (!interview) {
        return null;
    }
    return {
        scheduledAt: interview.scheduledAt,
        durationMinutes: interview.durationMinutes || DEFAULT_DURATION_MINUTES,
        location: interview.location || "",
        message: interview.message || "",
        response: interview.response || "pending",
        respondedAt: interview.respondedAt || null,
    };
}

module.exports = {
    DEFAULT_DURATION_MINUTES,
    MAX_LOCATION_LENGTH,
    MAX_MESSAGE_LENGTH,
    validateInterviewInput,
    publicInterview,
};
