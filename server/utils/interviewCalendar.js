// Builds a calendar file (.ics, RFC 5545) for one interview so the job seeker can add it to
// Google Calendar, Outlook or Apple Calendar (US-32). Pure functions: no files, no network.

const DEFAULT_DURATION_MINUTES = 60;

// 2026-11-20T19:00:00.000Z -> 20261120T190000Z
function toIcsDate(date) {
    return new Date(date).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

// Commas, semicolons, backslashes and line breaks have a special meaning in .ics text values.
function escapeText(text) {
    return String(text || "")
        .replace(/\\/g, "\\\\")
        .replace(/;/g, "\\;")
        .replace(/,/g, "\\,")
        .replace(/\r?\n/g, "\\n");
}

// Lines longer than 75 bytes are continued on the next line, which starts with one space.
function foldLine(line) {
    const bytes = Buffer.from(line, "utf8");
    if (bytes.length <= 75) {
        return line;
    }

    const parts = [];
    let current = "";
    for (const char of line) {
        const limit = parts.length === 0 ? 75 : 74;
        if (Buffer.byteLength(current + char, "utf8") > limit) {
            parts.push(current);
            current = char;
        } else {
            current += char;
        }
    }
    parts.push(current);
    return parts.join("\r\n ");
}

function buildInterviewIcs(application, job, now = new Date()) {
    const interview = application.interview;
    const start = new Date(interview.scheduledAt);
    const minutes = Number(interview.durationMinutes) || DEFAULT_DURATION_MINUTES;
    const end = new Date(start.getTime() + minutes * 60 * 1000);
    const title = job ? job.title : "a job";
    const company = job ? job.company : "";

    const description = [
        interview.message ? interview.message : "",
        interview.location ? `Where: ${interview.location}` : "",
    ].filter(Boolean).join("\n");

    const lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//CareerConnect//Interview//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "BEGIN:VEVENT",
        `UID:${application.id}-${toIcsDate(start)}@careerconnect`,
        `DTSTAMP:${toIcsDate(now)}`,
        `DTSTART:${toIcsDate(start)}`,
        `DTEND:${toIcsDate(end)}`,
        `SUMMARY:${escapeText(`Interview: ${title}${company ? ` at ${company}` : ""}`)}`,
        `LOCATION:${escapeText(interview.location)}`,
        `DESCRIPTION:${escapeText(description)}`,
        "END:VEVENT",
        "END:VCALENDAR",
    ];

    return lines.map(foldLine).join("\r\n") + "\r\n";
}

module.exports = { DEFAULT_DURATION_MINUTES, toIcsDate, escapeText, foldLine, buildInterviewIcs };
