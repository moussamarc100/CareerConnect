// US#06-SP4: the forward-only status rule the recruiter's dropdown uses, and the timeline order.
import test from 'node:test';
import assert from 'node:assert/strict';
import { isForwardChange, sortHistory } from '../src/utils/statusRules.js';

test('statuses only move forward, Rejected is allowed at any stage and is final', () => {
  assert.equal(isForwardChange('Applied', 'Under Review'), true);
  assert.equal(isForwardChange('Applied', 'Interview'), true);
  assert.equal(isForwardChange('Interview', 'Offered'), true);
  assert.equal(isForwardChange('Under Review', 'Rejected'), true);

  assert.equal(isForwardChange('Interview', 'Under Review'), false);
  assert.equal(isForwardChange('Offered', 'Rejected'), true);
  assert.equal(isForwardChange('Offered', 'Interview'), false);
  assert.equal(isForwardChange('Rejected', 'Interview'), false);
});

test('the timeline is sorted oldest first and the original list is not changed', () => {
  const history = [
    { status: 'Interview', changedAt: '2026-11-20T10:00:00Z' },
    { status: 'Applied', changedAt: '2026-11-10T10:00:00Z' },
    { status: 'Under Review', changedAt: '2026-11-15T10:00:00Z' },
  ];
  const copy = JSON.stringify(history);
  assert.deepEqual(sortHistory(history).map((entry) => entry.status), ['Applied', 'Under Review', 'Interview']);
  assert.equal(JSON.stringify(history), copy);
  assert.deepEqual(sortHistory(undefined), []);
});
