// Use Monday-to-Sunday UTC weeks so the totals do not change with time zones.
function mondayOf(date) {
  const monday = new Date(date);
  monday.setUTCHours(0, 0, 0, 0);
  const daysSinceMonday = (monday.getUTCDay() + 6) % 7;
  monday.setUTCDate(monday.getUTCDate() - daysSinceMonday);
  return monday;
}

// now is an argument so tests can use a fixed date. The input is never changed.
export function groupByWeek(applications, numberOfWeeks, now = new Date()) {
  const firstMonday = mondayOf(now);
  firstMonday.setUTCDate(firstMonday.getUTCDate() - (numberOfWeeks - 1) * 7);

  // Create every week first, including weeks that have no applications.
  const weeks = [];
  for (let index = 0; index < numberOfWeeks; index++) {
    const start = new Date(firstMonday);
    start.setUTCDate(start.getUTCDate() + index * 7);
    weeks.push({ weekStart: start.toISOString().slice(0, 10), count: 0 });
  }

  for (const application of applications) {
    const submitted = new Date(application.appliedAt);
    // Ignore missing, invalid or future dates in older saved records.
    if (!application.appliedAt || Number.isNaN(submitted.getTime()) || submitted > now) continue;
    const key = mondayOf(submitted).toISOString().slice(0, 10);
    const week = weeks.find(item => item.weekStart === key);
    // All statuses count: withdrawing does not undo the original submission.
    if (week) week.count++;
  }
  return weeks;
}
