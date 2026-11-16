# Chaymae's Sprint 3 test coverage

Run `npm ci --prefix server`, then:

- `npm test --prefix server`: real Express endpoints with fake JSON storage and a fake session.
- `npm run build --prefix pages`: production compilation of the profile page.

These commands run in the existing GitHub Actions pipeline on pushes and pull requests. No production accounts, real resumes or real AI services are used by these tests: the AI client is replaced by a mock, and the PDF and DOCX test resumes are created inside the tests.

| Issue / acceptance criteria | Automated evidence |
| --- | --- |
| #74 AT-31.1: a job seeker gets 403 on every recruiter endpoint and nothing changes | `server/tests/accessControl.test.js` |
| #74 AT-31.2: a logged-out user gets 401 on every recruiter endpoint | `server/tests/accessControl.test.js` |
| #74 AT-31.3: a recruiter gets 403 on another recruiter's posting and nothing changes | `server/tests/accessControl.test.js` |
| #74 AT-31.4: a job seeker only sees their own applications and notifications | `server/tests/accessControl.test.js` |
| #73 AT-30.1: with a resume, the user gets suggestions labelled AI-generated | `server/tests/resumeFeedback.test.js` |
| #73 AT-30.2: without a resume, 400 and no AI call | `server/tests/resumeFeedback.test.js` |
| #73 AT-30.3: AI failure gives a friendly error and a retry works | `server/tests/resumeFeedback.test.js` |
| #73 AT-30.4: a logged-out user gets 401 | `server/tests/resumeFeedback.test.js` |

Additional checks cover recruiters being refused, a deleted account, PDF and DOCX text extraction, unsupported .doc files, scanned or unreadable resumes, validation of the AI answer, a busy service (503) being retried, a missing API key, and each job seeker only sending their own resume.

## Demo steps

US-31 (access control)
1. Run `npm test --prefix server` and show the AT-31.1 to AT-31.4 lines passing.
2. Explain that the tests attack the API as a job seeker, as a logged-out user and as another recruiter, and that the data is compared before and after to prove that nothing changed.

US-30 (AI resume feedback)
1. Add your own Gemini key in `server/.env` (see `server/.env.example`), then start the server and the frontend.
2. Log in as a job seeker, upload a PDF resume with real text, and click "Get AI feedback" on the profile page.
3. Show the suggestions in Content, Formatting and Keywords, the "AI-generated" label and the warning that AI can be wrong.
4. Put a wrong key in `server/.env`, restart the server, and click the button again: a friendly error and a "Try again" button appear and the app does not crash.

Automated tests passed on November 13, 2026. The live AI call and the visual check of the profile page were tested by hand, because the automated tests never call the real AI service.