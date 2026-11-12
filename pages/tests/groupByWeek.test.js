import test from 'node:test';
import assert from 'node:assert/strict';
import { groupByWeek } from '../src/utils/groupByWeek.js';

const now = new Date('2026-11-12T12:00:00Z');
const application = (appliedAt, status = 'Applied') => ({ appliedAt, status });

test('counts three weeks and fills the empty week (AT-25.1 and AT-25.3)', () => {
  const input = [application('2026-10-19'), application('2026-11-02'),
    application('2026-11-03'), application('2026-11-10', 'Withdrawn')];
  const original = JSON.stringify(input);
  assert.deepEqual(groupByWeek(input, 4, now), [
    { weekStart: '2026-10-19', count: 1 },
    { weekStart: '2026-10-26', count: 0 },
    { weekStart: '2026-11-02', count: 2 },
    { weekStart: '2026-11-09', count: 1 },
  ]);
  assert.equal(JSON.stringify(input), original);
});

test('supports 12 weeks and excludes submissions outside the range (AT-25.2)', () => {
  const result = groupByWeek([application('2026-08-23T23:59:59Z'), application('2026-08-24')], 12, now);
  assert.equal(result.length, 12);
  assert.deepEqual(result[0], { weekStart: '2026-08-24', count: 1 });
  assert.equal(result.reduce((sum, week) => sum + week.count, 0), 1);
});

test('empty data produces only zero counts (AT-25.4)', () => {
  assert.deepEqual(groupByWeek([], 4, now).map(week => week.count), [0, 0, 0, 0]);
});

test('Sunday and Monday belong to separate weeks, including year boundaries', () => {
  const result = groupByWeek([
    application('2026-12-27T23:59:59Z'), application('2026-12-28T00:00:00Z'),
    application('2027-01-03T23:59:59Z'), application('2027-01-04T00:00:00Z'),
  ], 4, new Date('2027-01-04T12:00:00Z'));
  assert.deepEqual(result.map(week => week.count), [0, 1, 2, 1]);
});

test('uses the UTC instant for timestamps with offsets and across daylight-saving changes', () => {
  const result = groupByWeek([application('2026-11-08T23:30:00-05:00'),
    application('2026-11-01T01:30:00-04:00'), application('2026-11-01T01:30:00-05:00')], 4, now);
  assert.deepEqual(result.map(week => week.count), [0, 2, 0, 1]);
});

test('ignores missing, malformed, old and future timestamps', () => {
  const result = groupByWeek([{}, application(null), application('invalid'),
    application('2020-01-01'), application('2026-11-12T13:00:00Z')], 4, now);
  assert.equal(result.reduce((sum, week) => sum + week.count, 0), 0);
});
