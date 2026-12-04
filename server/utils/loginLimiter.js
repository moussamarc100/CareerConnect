// Blocks an email after too many failed logins in a time window (in memory).
const MAX_FAILURES = 5;
const WINDOW_MS = 10 * 60 * 1000;

function createLoginLimiter({ maxFailures = MAX_FAILURES, windowMs = WINDOW_MS, now = Date.now } = {}) {
  const failures = new Map();

  // Failures that are still inside the window.
  function recent(key) {
    const cutoff = now() - windowMs;
    const list = (failures.get(key) || []).filter((time) => time > cutoff);
    if (list.length) {
      failures.set(key, list);
    } else {
      failures.delete(key);
    }
    return list;
  }

  return {
    check(key) {
      const list = recent(key);
      if (list.length < maxFailures) {
        return { blocked: false, retryAfterSeconds: 0 };
      }
      const waitMs = list[0] + windowMs - now();
      return { blocked: true, retryAfterSeconds: Math.max(1, Math.ceil(waitMs / 1000)) };
    },
    recordFailure(key) {
      const list = recent(key);
      list.push(now());
      failures.set(key, list);
    },
    reset(key) {
      failures.delete(key);
    },
  };
}

module.exports = { createLoginLimiter, loginLimiter: createLoginLimiter() };