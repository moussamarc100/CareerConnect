// US#03-SP4, AT8: every AI result in the UI carries the "AI-generated" badge and a
// notice that the suggestions can be wrong and that data is sent to Gemini.
//
// The two components are React/TSX files that need the Vite build to run, so this
// test checks their source directly: the badge element and the notice sentences must
// be present, and the badge must depend on the aiGenerated flag where a non-AI result
// is possible (job matching has a keyword fallback).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (file) => fs.readFileSync(path.join(here, '..', 'src', file), 'utf8');

test('AT8: resume feedback shows the AI-generated badge and the limitation and privacy notice', () => {
  const source = read('ResumeFeedback.tsx');

  assert.match(source, /className="ai-badge">AI-generated</, 'badge is rendered');
  assert.match(source, /AI suggestions can be wrong\. Check them before you change your resume\./, 'limitation notice');
  assert.match(source, /sent to Google's Gemini service/, 'the user is told where the text goes');
});

test('AT8: recommended jobs show the badge only for AI results, with the limitation and privacy notice', () => {
  const source = read('RecommendedJobs.jsx');

  assert.match(source, /result\.aiGenerated && <span className="ai-badge">AI-generated<\/span>/,
    'badge is tied to the aiGenerated flag, so the keyword fallback is not labelled as AI');
  assert.match(source, /AI recommendations can be wrong\./, 'limitation notice');
  assert.match(source, /sent to\s+Google's Gemini service/, 'the user is told where the data goes');
  assert.match(source, /result\.notice/, 'the fallback notice from the server is displayed');
});

test('AT8: the badge has a visible style', () => {
  const css = ['ResumeFeedback.css', 'RecommendedJobs.css']
    .map((file) => read(file))
    .join('\n');
  assert.match(css, /\.ai-badge\s*\{/, 'the .ai-badge class is styled');
});
