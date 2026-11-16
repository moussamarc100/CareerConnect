import test from 'node:test';
import assert from 'node:assert/strict';
import { filterApplicants, isInvalidRange } from '../src/utils/applicantFilters.js';

// Build timestamps in local time so the tests pass in any time zone (CI runs in UTC).
const at = (day, hour = 12) => new Date(2026, 10, day, hour).toISOString();
const app = (id, day, status = 'Applied', extra = {}) =>
  ({ id, appliedAt: at(day, extra.hour ?? 12), status, shortlisted: false, ...extra });

const APPS = [
  app('a', 2, 'Applied'),
  app('b', 5, 'Interview'),
  app('c', 8, 'Interview', { shortlisted: true }),
  app('d', 12, 'Rejected'),
];
const ids = (list) => list.map((item) => item.id);

test('AT-22.1: only applicants inside the from/to range are shown', () => {
  assert.deepEqual(ids(filterApplicants(APPS, { from: '2026-11-04', to: '2026-11-10' })), ['c', 'b']);
});

test('AT-22.1: both ends of the range are inclusive, including late on the last day', () => {
  const edge = [app('early', 4, 'Applied', { hour: 0 }), app('late', 10, 'Applied', { hour: 23 })];
  assert.deepEqual(ids(filterApplicants(edge, { from: '2026-11-04', to: '2026-11-10' })), ['late', 'early']);
});

test('AT-22.1: only "from" or only "to" also works', () => {
  assert.deepEqual(ids(filterApplicants(APPS, { from: '2026-11-08' })), ['d', 'c']);
  assert.deepEqual(ids(filterApplicants(APPS, { to: '2026-11-05' })), ['b', 'a']);
});

test('AT-22.2: the date range combines with status and shortlist filters', () => {
  const range = { from: '2026-11-01', to: '2026-11-06' };
  assert.deepEqual(ids(filterApplicants(APPS, { ...range, status: 'Interview' })), ['b']);
  assert.deepEqual(ids(filterApplicants(APPS, { status: 'Interview', shortlistedOnly: true })), ['c']);
  assert.deepEqual(ids(filterApplicants(APPS, { ...range, status: 'Interview', shortlistedOnly: true })), []);
});

test('AT-22.3: a range that matches nobody returns an empty list', () => {
  assert.deepEqual(filterApplicants(APPS, { from: '2026-12-01', to: '2026-12-31' }), []);
});

test('AT-22.4: "oldest" puts the earliest application first, "newest" is the default', () => {
  assert.deepEqual(ids(filterApplicants(APPS, { sort: 'oldest' })), ['a', 'b', 'c', 'd']);
  assert.deepEqual(ids(filterApplicants(APPS)), ['d', 'c', 'b', 'a']);
});

test('the input array is not modified', () => {
  const copy = JSON.stringify(APPS);
  filterApplicants(APPS, { sort: 'oldest', from: '2026-11-03' });
  assert.equal(JSON.stringify(APPS), copy);
});

test('isInvalidRange flags a "from" date after the "to" date', () => {
  assert.equal(isInvalidRange('2026-11-10', '2026-11-01'), true);
  assert.equal(isInvalidRange('2026-11-01', '2026-11-01'), false);
  assert.equal(isInvalidRange('2026-11-01', ''), false);
  assert.equal(isInvalidRange('', ''), false);
});
