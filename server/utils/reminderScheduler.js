// US#08-SP4: runs the reminder checks on a timer so reminders arrive even when nobody opens the bell.
const notifications = require("./notifications");

// How often the checks run while the server is up.
const REMINDER_INTERVAL_MS = 60 * 60 * 1000;

// The three reminder checks, in the order they run. Each one takes "now" and returns how many
// reminders it created. Looked up when they run, so tests can replace them.
function defaultChecks() {
    return {
        deadlines: notifications.checkDeadlines,
        followUps: notifications.checkFollowUps,
        interviews: notifications.checkInterviewReminders,
    };
}

// Runs every check once. A check that throws is logged and skipped, so the other checks
// still run and the server keeps going (AT7). Returns { checkName: createdCount or null if it failed }.
function runReminderChecks({ now = () => new Date(), checks = defaultChecks(), logger = console } = {}) {
    const at = now();
    const results = {};

    for (const [name, check] of Object.entries(checks)) {
        try {
            results[name] = check(at) || 0;
        } catch (error) {
            results[name] = null;
            logger.error(`Reminder check "${name}" failed:`, error.message);
        }
    }
    return results;
}

// Runs the checks right away (to catch reminders that became due while the server was off),
// then every intervalMs. Returns { stop } so tests and shutdown code can cancel the timer.
function startReminderScheduler({
    intervalMs = REMINDER_INTERVAL_MS,
    setIntervalFn = setInterval,
    clearIntervalFn = clearInterval,
    ...options
} = {}) {
    runReminderChecks(options);

    const timer = setIntervalFn(() => runReminderChecks(options), intervalMs);
    // The timer alone should not keep Node running (for example at the end of a test run).
    if (timer && typeof timer.unref === "function") {
        timer.unref();
    }

    return { stop: () => clearIntervalFn(timer) };
}

module.exports = { REMINDER_INTERVAL_MS, runReminderChecks, startReminderScheduler };
