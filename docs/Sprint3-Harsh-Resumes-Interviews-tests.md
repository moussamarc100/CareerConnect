# Harsh's Sprint 3 test coverage (US-32 interviews and US-33 resumes)

Features: **US-32** (schedule interviews and answer invitations) and **US-33** (multiple named resumes, primary resume, resume choice when applying, AI feedback on any resume; builds on US-30).

Run `npm ci --prefix server`, then:

- `npm test --prefix server`: real Express endpoints with fake JSON storage and a fake session.
- `npm test --prefix pages`: helper tests and component tests (React + a fake browser).
- `npm run build --prefix pages`: production compilation of the pages.

These run in the existing GitHub Actions pipeline. No real accounts, real resumes or real AI service are used: the AI client is replaced by a mock, and the test PDFs are created inside the tests. Resume files go to a temporary folder.

## US-32: Schedule interviews and respond to invitations

| Acceptance test | Automated evidence |
| --- | --- |
| AT-32.1: scheduling sets the status to Interview, adds a history entry and sends exactly one "interview" notification (job, company and interview time) | `server/tests/interview.test.js` |
| AT-32.2: accepting is saved and the owner recruiter is notified | `server/tests/interview.test.js`, `pages/tests/resumeInterviewUi.test.js` |
| AT-32.3: declining is saved and the recruiter is notified | `server/tests/interview.test.js`, `pages/tests/resumeInterviewUi.test.js` |
| AT-32.4: a missing, invalid or past date, a missing location or bad values give 400 and nothing changes | `server/tests/interview.test.js`, `pages/tests/resumeInterviewUi.test.js` |
| AT-32.5: another recruiter's posting gives 403, a seeker 403, a logged-out user 401, and nothing changes | `server/tests/interview.test.js` |
| AT-32.6: another seeker cannot answer or download the interview (404) | `server/tests/interview.test.js` |
| AT-32.7: withdrawn, rejected or offered applications cannot get an interview (409) | `server/tests/interview.test.js` |
| AT-32.8: an interview within 24 hours gets exactly one reminder, even when checked twice | `server/tests/interview.test.js` |
| AT-32.9: the calendar file (.ics) has the right time, place and job title | `server/tests/interview.test.js` |
| AT-32.10: a notification failure does not cancel the interview | `server/tests/interview.test.js` |

Additional checks: rescheduling resets the answer, notifies again and removes the follow-up reminder; the same answer twice does not notify twice; answers are refused for a bad value, a past interview or a changed status; reminders skip declined, past, far-away and inactive interviews, and a new time gets a new reminder; the generic status route is unchanged; .ics escaping and line folding; the notification bell opens the right page for each new notification type; the seeker card and the recruiter panel behave correctly (accept/decline, local validation, locked for decided applications).

## US-33: Multiple named resumes with AI feedback

| Acceptance test | Automated evidence |
| --- | --- |
| AT-33.1: the first resume uploaded becomes primary | `server/tests/resumes.test.js` |
| AT-33.2: a second resume is added and the first stays primary | `server/tests/resumes.test.js` |
| AT-33.3: setting a primary resume leaves exactly one primary | `server/tests/resumes.test.js`, `pages/tests/resumeInterviewUi.test.js` |
| AT-33.4: a 6th resume is refused and nothing is saved | `server/tests/resumes.test.js`, `pages/tests/resumeInterviewUi.test.js` |
| AT-33.5: bad type, big file, too long or duplicate name are refused | `server/tests/resumes.test.js`, `pages/tests/interviewFormat.test.js` |
| AT-33.6: deleting the primary promotes the newest remaining resume | `server/tests/resumes.test.js` |
| AT-33.7: applying with a chosen resume stores its id, file name and label | `server/tests/resumes.test.js`, `pages/tests/resumeInterviewUi.test.js` |
| AT-33.8: applying without choosing attaches the primary resume | `server/tests/resumes.test.js`, `pages/tests/resumeInterviewUi.test.js` |
| AT-33.9: renaming or deleting a resume later does not change a submitted application | `server/tests/resumes.test.js` |
| AT-33.10: another user's resume cannot be attached to an application | `server/tests/resumes.test.js` |
| AT-33.11: feedback is created for the chosen resume (AI mocked) | `server/tests/resumes.test.js` |
| AT-33.12: feedback for another user's or an unknown resume gives 404 and no AI call | `server/tests/resumes.test.js` |
| AT-33.13: a profile with only the old single resume still works | `server/tests/resumes.test.js` |
| AT-33.14: a logged-out user gets 401 on every resume endpoint | `server/tests/resumes.test.js` |
| AT-33.15: a recruiter gets 403 on every resume endpoint | `server/tests/resumes.test.js` |

Additional checks: renaming, blank names falling back to the file name, owner-only access to files, the old single-resume routes still working on the primary resume, the helper functions in `server/utils/resumes.js`, and the apply form preselecting the primary resume.

## Demo steps

1. **Profile:** show two resumes ("Dev CV" primary, "Data CV"). Click "Get AI feedback" on "Data CV" and show the label in the result.
2. **Job page:** click Apply, show the resume selector with the primary preselected, choose "Dev CV", optionally get AI feedback, submit.
3. **Recruiter:** the bell shows the new application. Open the candidate and show "Sent as Dev CV" and the resume file.
4. **Recruiter:** click "Schedule interview", choose a time, add a link and a message, send.
5. **Job seeker:** the bell shows a highlighted interview invitation. Open My Applications, show "Upcoming Interviews", click "Add to calendar", then "Accept".
6. **Recruiter:** the bell shows that the candidate accepted. Click it to land on the candidate with the "Accepted" badge.
7. Show the green GitHub Actions run and the acceptance tests above.
