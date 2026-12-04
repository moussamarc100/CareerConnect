// Small helpers for the recruiter analytics section (US#09-SP4).
export const PIPELINE_ORDER = ["Applied", "Under Review", "Interview", "Offered", "Rejected"];

// One entry per status, in pipeline order, with its share of all applicants (whole percent).
export function pipelineSegments(pipeline) {
  const counts = PIPELINE_ORDER.map((status) => ({
    status,
    count: Number(pipeline && pipeline[status]) || 0,
  }));
  const total = counts.reduce((sum, item) => sum + item.count, 0);
  return counts.map((item) => ({
    ...item,
    percent: total === 0 ? 0 : Math.round((item.count / total) * 100),
  }));
}

// Bar height (0-100) for each week. The busiest week is 100; a week with applications never shows an empty bar.
export function weeklyBars(weekly) {
  const list = Array.isArray(weekly) ? weekly : [];
  const max = list.reduce((highest, week) => Math.max(highest, week.count), 0);
  return list.map((week) => ({
    ...week,
    height: max === 0 ? 0 : Math.max(week.count > 0 ? 6 : 0, Math.round((week.count / max) * 100)),
  }));
}

export function hasAnyData(stats) {
  return Boolean(stats) && (stats.totalApplications > 0 || (stats.weekly || []).some((week) => week.count > 0));
}

export function formatWeekLabel(weekStart) {
  const date = new Date(`${weekStart}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? weekStart
    : date.toLocaleDateString("en-CA", { month: "short", day: "numeric", timeZone: "UTC" });
}
