import test from 'node:test';
import assert from 'node:assert/strict';
import { pipelineRows, weeklyReceived } from '../src/utils/recruiterAnalytics.js';

const now = new Date('2026-11-12T12:00:00Z');

test('AT-4: the pipeline lists the five statuses in order and adds up to the total', () => {
  const stats = { total: 10, applied: 4, underReview: 2, interviews: 2, offers: 1, rejections: 1 };
  const rows = pipelineRows(stats);
  assert.deepEqual(rows.map((row) => row.label),
    ['Applied', 'Under Review', 'Interview', 'Offered', 'Rejected']);
  assert.deepEqual(rows.map((row) => row.count), [4, 2, 2, 1, 1]);
  assert.equal(rows.reduce((sum, row) => sum + row.count, 0), stats.total);
});

test('AT-5: applications per week for 4 and for 12 weeks, zero weeks included', () => {
  const dates = ['2026-10-19', '2026-11-02', '2026-11-03'];

  const four = weeklyReceived(dates, 4, now);
  assert.deepEqual(four.weeks.map((week) => week.count), [1, 0, 2, 0]);
  assert.equal(four.total, 3);
  assert.equal(four.max, 2);

  const twelve = weeklyReceived(dates, 12, now);
  assert.equal(twelve.weeks.length, 12);
  assert.equal(twelve.total, 3);
});

test('AT-6: no data gives zeros and never breaks the chart', () => {
  assert.deepEqual(pipelineRows(undefined).map((row) => row.count), [0, 0, 0, 0, 0]);
  assert.deepEqual(pipelineRows({}).map((row) => row.count), [0, 0, 0, 0, 0]);

  for (const empty of [[], undefined, null]) {
    const result = weeklyReceived(empty, 4, now);
    assert.equal(result.weeks.length, 4);
    assert.equal(result.total, 0);
    assert.equal(result.max, 1, 'max is never 0');
  }
});
