import { test } from "node:test";
import assert from "node:assert/strict";
import { pipelineSegments, weeklyBars, hasAnyData, formatWeekLabel } from "../src/utils/recruiterAnalytics.js";

test("pipelineSegments keeps the pipeline order and gives whole percentages", () => {
  const segments = pipelineSegments({ Applied: 2, Interview: 1, Offered: 1 });
  assert.deepEqual(segments.map((item) => item.status), ["Applied", "Under Review", "Interview", "Offered", "Rejected"]);
  assert.deepEqual(segments.map((item) => item.count), [2, 0, 1, 1, 0]);
  assert.deepEqual(segments.map((item) => item.percent), [50, 0, 25, 25, 0]);
});

test("pipelineSegments handles missing or empty data", () => {
  assert.ok(pipelineSegments(undefined).every((item) => item.count === 0 && item.percent === 0));
  assert.ok(pipelineSegments({}).every((item) => item.percent === 0));
});

test("weeklyBars scales to the busiest week and never hides a non-empty week", () => {
  const bars = weeklyBars([
    { weekStart: "2026-11-16", count: 0 },
    { weekStart: "2026-11-23", count: 1 },
    { weekStart: "2026-11-30", count: 100 },
  ]);
  assert.deepEqual(bars.map((bar) => bar.height), [0, 6, 100]);
  assert.deepEqual(weeklyBars(undefined), []);
  assert.ok(weeklyBars([{ weekStart: "2026-11-30", count: 0 }]).every((bar) => bar.height === 0));
});

test("hasAnyData is false for an empty recruiter and true once anything exists", () => {
  assert.equal(hasAnyData(null), false);
  assert.equal(hasAnyData({ totalApplications: 0, weekly: [{ count: 0 }] }), false);
  assert.equal(hasAnyData({ totalApplications: 1, weekly: [] }), true);
  assert.equal(hasAnyData({ totalApplications: 0, weekly: [{ count: 2 }] }), true);
});

test("formatWeekLabel gives a short date and falls back to the raw text", () => {
  assert.match(formatWeekLabel("2026-11-30"), /Nov/);
  assert.equal(formatWeekLabel("nope"), "nope");
});
