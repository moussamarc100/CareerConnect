// US#05-SP4: the query string the job search page sends and keeps in its URL.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSearchParams } from '../src/utils/jobSearchParams.js';

test('only filters with a value are sent, trimmed', () => {
  const params = buildSearchParams({ keyword: '  acme ', location: '', type: 'Contract', minSalary: ' ' });
  assert.equal(params.toString(), 'keyword=acme&type=Contract');
});

test('the page is added after page 1 only, and special characters are encoded', () => {
  assert.equal(buildSearchParams({ keyword: 'C++ & 100%' }, 1).toString(), 'keyword=C%2B%2B+%26+100%25');
  assert.equal(buildSearchParams({}, 3).toString(), 'page=3');
  assert.equal(buildSearchParams({}, 0).toString(), '');
  assert.equal(buildSearchParams(undefined).toString(), '');
});
