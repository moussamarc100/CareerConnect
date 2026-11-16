// US-22: filter a posting's applicants by status, shortlist and date applied, then sort.
// Kept free of React so it can be unit-tested with node --test.

// "2026-11-05" from an <input type="date"> -> start (or end) of that day in local time.
function dayBoundary(value, endOfDay) {
  if (!value) return null;
  const date = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00"}`);
  return Number.isNaN(date.getTime()) ? null : date.getTime();
}

// True when both dates are set and "from" is after "to".
export function isInvalidRange(from, to) {
  const start = dayBoundary(from, false);
  const end = dayBoundary(to, true);
  return start !== null && end !== null && start > end;
}

/**
 * @param {Array} applications  applicants as returned by GET /api/jobs/:id/applications
 * @param {Object} options
 * @param {string} [options.status="All"]        "All" or one application status
 * @param {boolean} [options.shortlistedOnly]   keep shortlisted applicants only
 * @param {string} [options.from]               "YYYY-MM-DD", inclusive
 * @param {string} [options.to]                 "YYYY-MM-DD", inclusive (whole day)
 * @param {"newest"|"oldest"} [options.sort="newest"]
 * @returns {Array} a new array; the input is not modified
 */
export function filterApplicants(applications, options = {}) {
  const { status = "All", shortlistedOnly = false, from = "", to = "", sort = "newest" } = options;
  const start = dayBoundary(from, false);
  const end = dayBoundary(to, true);

  const result = applications.filter((app) => {
    if (status !== "All" && app.status !== status) return false;
    if (shortlistedOnly && !app.shortlisted) return false;

    if (start !== null || end !== null) {
      const applied = new Date(app.appliedAt).getTime();
      if (Number.isNaN(applied)) return false;
      if (start !== null && applied < start) return false;
      if (end !== null && applied > end) return false;
    }
    return true;
  });

  const direction = sort === "oldest" ? 1 : -1;
  return result.sort(
    (a, b) => direction * (new Date(a.appliedAt).getTime() - new Date(b.appliedAt).getTime())
  );
}
