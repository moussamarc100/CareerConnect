// Limits how often one user can call an AI endpoint (US#03-SP4, AT6).
//
// Every call to Gemini costs money and takes a few seconds, so a user who
// clicks "Get AI feedback" in a loop should get a polite 429 instead of
// starting ten requests. The limit is per user and per endpoint name, using a
// sliding window: a request is allowed when fewer than `limit` requests were
// made in the last `windowMs` milliseconds.
//
// Defaults: 10 requests per hour. Both numbers can be changed with the
// AI_RATE_LIMIT and AI_RATE_WINDOW_MS environment variables (tests set them
// low so the limit can be reached quickly).
//
// The counters live in memory, which is enough for a single server process.
// They are also reset when the server restarts.

const DEFAULT_LIMIT = 10;
const DEFAULT_WINDOW_MS = 60 * 60 * 1000; // one hour

// key = "<endpoint name>:<user id>" -> list of request timestamps (ms)
const requestLog = new Map();

function readSetting(name, fallback) {
    const value = Number(process.env[name]);
    return Number.isFinite(value) && value > 0 ? value : fallback;
}

// Returns the timestamps still inside the window, dropping the old ones.
function recentRequests(key, now, windowMs) {
    const kept = (requestLog.get(key) || []).filter((time) => now - time < windowMs);
    requestLog.set(key, kept);
    return kept;
}

// Builds the middleware for one endpoint. `name` keeps the counters of the
// resume feedback and job matching endpoints separate.
function aiRateLimit(name) {
    return function checkAiRateLimit(req, res, next) {
        const userId = req.session && req.session.userId;

        // requireLogin runs before this middleware, so a missing user id means
        // the request will be refused anyway. Let it through to keep one 401 path.
        if (!userId) {
            return next();
        }

        const limit = readSetting("AI_RATE_LIMIT", DEFAULT_LIMIT);
        const windowMs = readSetting("AI_RATE_WINDOW_MS", DEFAULT_WINDOW_MS);
        const now = Date.now();
        const key = `${name}:${userId}`;
        const recent = recentRequests(key, now, windowMs);

        if (recent.length >= limit) {
            // Tell the browser when the oldest request leaves the window.
            const retryAfterSeconds = Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000));
            res.setHeader("Retry-After", String(retryAfterSeconds));
            return res.status(429).json({
                message: `You have reached the limit of ${limit} AI requests per ${describeWindow(windowMs)}. Please try again later.`,
                retryAfterSeconds,
            });
        }

        recent.push(now);
        return next();
    };
}

// "hour", "10 minutes", "30 seconds"... for the error message.
function describeWindow(windowMs) {
    if (windowMs === 60 * 60 * 1000) {
        return "hour";
    }
    if (windowMs >= 60 * 1000) {
        return `${Math.round(windowMs / 60000)} minutes`;
    }
    return `${Math.round(windowMs / 1000)} seconds`;
}

// Used by tests so one test's requests never count against the next test.
function resetAiRateLimits() {
    requestLog.clear();
}

module.exports = { aiRateLimit, resetAiRateLimits, DEFAULT_LIMIT, DEFAULT_WINDOW_MS };
