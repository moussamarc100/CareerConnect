// US#06-SP4: the order an application moves through, shared by the recruiter's status dropdown.
// Mirrors the rule in server/routes/applications.js:
// Applied -> Under Review -> Interview -> Offered, "Rejected" at any stage (even after an offer),
// and nothing changes after "Rejected".
export const STATUS_ORDER = ["Applied", "Under Review", "Interview", "Offered"];
export const FINAL_STATUSES = ["Rejected"];

export function isForwardChange(from, to) {
  if (FINAL_STATUSES.includes(from)) {
    return false;
  }
  if (to === "Rejected") {
    return true;
  }
  return STATUS_ORDER.indexOf(to) > STATUS_ORDER.indexOf(from);
}

// Oldest change first, so the timeline reads top to bottom: Applied -> ... -> current status.
export function sortHistory(history) {
  return [...(history || [])].sort(
    (a, b) => new Date(a.changedAt).getTime() - new Date(b.changedAt).getTime()
  );
}
