// Turns the recruiter statistics from GET /api/jobs/mine/stats into what the screen shows.
import { groupByWeek } from "./groupByWeek.js";

const PIPELINE = [
  ["Applied", "applied"],
  ["Under Review", "underReview"],
  ["Interview", "interviews"],
  ["Offered", "offers"],
  ["Rejected", "rejections"],
];

// One row per status, in pipeline order. Missing numbers count as 0.
export function pipelineRows(stats) {
  return PIPELINE.map(([label, key]) => ({ label, count: (stats && stats[key]) || 0 }));
}

// Applications received per week for the last N weeks, zero weeks included.
// "max" is never 0, so a bar can always be scaled without dividing by zero.
export function weeklyReceived(appliedDates, numberOfWeeks, now = new Date()) {
  const applications = (appliedDates || []).map((appliedAt) => ({ appliedAt }));
  const weeks = groupByWeek(applications, numberOfWeeks, now);
  return {
    weeks,
    max: Math.max(1, ...weeks.map((week) => week.count)),
    total: weeks.reduce((sum, week) => sum + week.count, 0),
  };
}