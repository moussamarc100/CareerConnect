// Unit tests for utils/interviewCalendar.js (US-32 interview .ics download).
// These are pure functions, so no server is needed.

const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  DEFAULT_DURATION_MINUTES,
  toIcsDate,
  escapeText,
  foldLine,
  buildInterviewIcs,
} = require('../utils/interviewCalendar');

test('toIcsDate writes UTC dates in the compact RFC 5545 form', () => {
  assert.equal(toIcsDate('2026-11-20T19:00:00.000Z'), '20261120T190000Z');
  assert.equal(toIcsDate(new Date(Date.UTC(2026, 0, 5, 8, 30, 15))), '20260105T083015Z');
});

test('escapeText protects the characters that have a meaning in .ics files', () => {
  assert.equal(escapeText('Room 4, floor 2; bring ID\\ok'), 'Room 4\\, floor 2\\; bring ID\\\\ok');
  assert.equal(escapeText('line one\nline two\r\nline three'), 'line one\\nline two\\nline three');
  assert.equal(escapeText(null), '', 'missing text becomes an empty string');
});

test('foldLine keeps short lines and folds long ones at 75 bytes with a leading space', () => {
  const short = 'SUMMARY:Interview';
  assert.equal(foldLine(short), short);

  const long = 'DESCRIPTION:' + 'a'.repeat(200);
  const folded = foldLine(long);
  const pieces = folded.split('\r\n');

  assert.ok(pieces.length > 1);
  assert.ok(Buffer.byteLength(pieces[0]) <= 75);
  for (const continuation of pieces.slice(1)) {
    assert.ok(continuation.startsWith(' '), 'continuation lines start with a space');
    assert.ok(Buffer.byteLength(continuation) <= 75);
  }
  assert.equal(folded.replace(/\r\n /g, ''), long, 'unfolding gives the original line back');
});

test('foldLine counts bytes, not characters, so accented text folds correctly', () => {
  const line = 'SUMMARY:' + 'é'.repeat(60); // 2 bytes each -> 128 bytes
  const pieces = foldLine(line).split('\r\n');
  for (const piece of pieces) {
    assert.ok(Buffer.byteLength(piece) <= 75);
  }
});

test('buildInterviewIcs produces one valid event with start, end, summary, location and description', () => {
  const application = {
    id: 'app-1',
    interview: {
      scheduledAt: '2026-11-20T19:00:00.000Z',
      durationMinutes: 45,
      location: 'Teams call',
      message: 'Please have your portfolio ready.',
    },
  };
  const job = { title: 'Junior Developer', company: 'Acme, Inc.' };
  const ics = buildInterviewIcs(application, job, new Date('2026-11-15T12:00:00Z'));

  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.ok(ics.includes('BEGIN:VEVENT\r\n') && ics.includes('END:VEVENT\r\n'));
  assert.ok(ics.includes('UID:app-1-20261120T190000Z@careerconnect'));
  assert.ok(ics.includes('DTSTAMP:20261115T120000Z'));
  assert.ok(ics.includes('DTSTART:20261120T190000Z'));
  assert.ok(ics.includes('DTEND:20261120T194500Z'), 'end = start + 45 minutes');
  assert.ok(ics.includes('SUMMARY:Interview: Junior Developer at Acme\\, Inc.'), 'the comma in the company is escaped');
  assert.ok(ics.includes('LOCATION:Teams call'));
  assert.ok(ics.includes('DESCRIPTION:Please have your portfolio ready.\\nWhere: Teams call'));
});

test('buildInterviewIcs falls back to 60 minutes and generic text when details are missing', () => {
  const application = { id: 'app-2', interview: { scheduledAt: '2026-12-01T15:00:00.000Z' } };
  const ics = buildInterviewIcs(application, null);

  assert.equal(DEFAULT_DURATION_MINUTES, 60);
  assert.ok(ics.includes('DTEND:20261201T160000Z'));
  assert.ok(ics.includes('SUMMARY:Interview: a job'));
  assert.ok(ics.includes('LOCATION:\r\n'));
  assert.ok(ics.includes('DESCRIPTION:\r\n'));
});
