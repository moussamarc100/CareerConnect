// Runs the reminder checks on a timer, so reminders are created even when nobody
// opens the notification bell (US#08-SP4). Each check is isolated: if one throws, the
// error is logged and the others still run, and the server keeps running.
const notifications = require("./notifications");

const DEFAULT_INTERVAL_MS = 60 * 60 * 1000;

function runReminderChecks({ now = () => new Date(), checks = notifications, logger = console } = {}) {
    const results = {};
    const names = ["checkDeadlines", "checkFollowUps", "checkInterviewReminders"];

    for (const name of names) {
        try {
            results[name] = checks[name](now());
        } catch (error) {
            results[name] = null;
            logger.error(`Reminder check ${name} failed:`, error.message);
        }
    }

    return results;
}

// Runs the checks once now, then every intervalMs. Returns a stop() function.
function startReminderScheduler({
    intervalMs = Number(process.env.REMINDER_INTERVAL_MS) || DEFAULT_INTERVAL_MS,
    now,
    checks,
    logger,
    setIntervalFn = setInterval,
    clearIntervalFn = clearInterval,
} = {}) {
    const run = () => runReminderChecks({ now, checks, logger });
    run();

    const timer = setIntervalFn(run, intervalMs);
    if (timer && typeof timer.unref === "function") {
        timer.unref();
    }

    return () => clearIntervalFn(timer);
}

module.exports = { runReminderChecks, startReminderScheduler, DEFAULT_INTERVAL_MS };
