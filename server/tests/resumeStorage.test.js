// Unit tests for utils/resumeStorage.js: files are written to a temporary folder
// (RESUME_DIR) so the real uploads/ folder is never touched.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');

process.env.RESUME_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'resume-storage-'));

const {
  RESUME_DIR,
  saveResumeFile,
  readResumeFile,
  removeResumeIfUnused,
  sendResumeFile,
} = require('../utils/resumeStorage');

test('saveResumeFile and readResumeFile round-trip a buffer', () => {
  saveResumeFile('resume-1.pdf', Buffer.from('%PDF-1.4 hello'));
  assert.equal(readResumeFile('resume-1.pdf').toString(), '%PDF-1.4 hello');
  assert.equal(readResumeFile('does-not-exist.pdf'), null, 'a missing file gives null, not an exception');
});

test('resume ids cannot escape the resume folder', () => {
  saveResumeFile('../../escape.txt', Buffer.from('nope'));
  assert.ok(fs.existsSync(path.join(RESUME_DIR, 'escape.txt')), 'only the base name is used');
  assert.ok(!fs.existsSync(path.join(RESUME_DIR, '..', '..', 'escape.txt')));
  assert.equal(readResumeFile('../../escape.txt').toString(), 'nope');
});

test('removeResumeIfUnused deletes a file only when no application points to it', async () => {
  saveResumeFile('used.pdf', Buffer.from('used'));
  saveResumeFile('unused.pdf', Buffer.from('unused'));
  const applications = [{ resumeId: 'used.pdf' }];

  removeResumeIfUnused('used.pdf', applications);
  removeResumeIfUnused('unused.pdf', applications);
  removeResumeIfUnused('', applications); // an empty id is ignored
  removeResumeIfUnused('never-existed.pdf', applications); // a missing file is not an error

  // unlink is asynchronous; give it a moment.
  await new Promise((resolve) => setTimeout(resolve, 50));

  assert.ok(fs.existsSync(path.join(RESUME_DIR, 'used.pdf')), 'a resume attached to an application is kept');
  assert.ok(!fs.existsSync(path.join(RESUME_DIR, 'unused.pdf')), 'an unused resume is removed');
});

test('sendResumeFile sets safe headers for an existing file and 404 for a missing one', async () => {
  saveResumeFile('send-me.pdf', Buffer.from('%PDF-1.4 send me'));

  const app = express();
  app.get('/ok', (req, res) => sendResumeFile(res, 'send-me.pdf', 'My CV (final) <v2>.pdf'));
  app.get('/missing', (req, res) => sendResumeFile(res, 'nothing-here.pdf', 'x.pdf'));
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  try {
    const ok = await fetch(`${base}/ok`);
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.get('content-disposition'), 'inline; filename="My CV _final_ _v2_.pdf"',
      'unsafe characters in the download name are replaced');
    assert.equal(ok.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(await ok.text(), '%PDF-1.4 send me');

    const missing = await fetch(`${base}/missing`);
    assert.equal(missing.status, 404);
    assert.equal((await missing.json()).message, 'The resume file could not be found.');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
