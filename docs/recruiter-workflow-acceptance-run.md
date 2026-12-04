# Recruiter workflow: end-to-end acceptance run

Story: "As a recruiter, I want to manage my postings and review candidates from one place."
Run on: 2026-12-03, by Wiame, on branch `feature/us-recruiter-workspace`.

## How to run it

1. Start the server (`cd server`, `npm start`) and the front end (`cd pages`, `npm run dev`).
2. Use two browsers: a normal window for the recruiter, a private window for the job seeker (they share one session cookie otherwise).
3. For each row, do the steps, then mark the result.

## Automated tests (run in CI)

| AT | What it checks | Test |
|----|----------------|------|
| AT1 | A valid posting is in my list and in job search | `server/tests/postingValidation.test.js` (AT-1) |
| AT2 | Missing field, salary max < min, past deadline give a message per field | `server/tests/postingValidation.test.js` (AT-2) |
| AT3 | Editing the text updates search and the applicants page, applications unchanged | `server/tests/postingValidation.test.js` (AT-3) |
| AT4 | Archiving keeps all applications and removes the posting from search | `server/tests/archivePostings.test.js` (AT-20.1, AT-20.2) |
| AT5 | Status + date range + shortlist filters together | `pages/tests/applicantFilters.test.js` (AT5) |
| AT6 | Another recruiter or a job seeker gets 403 | `server/tests/accessControl.test.js` (AT-31.1 to AT-31.3), `archivePostings.test.js` (AT-20.4) |
| AT7 | A status change notifies the job seeker and updates the history | `server/tests/notifications` and application tests (AT-28.1, AT-28.2, US-19) |

## Manual run in the browser

| # | Steps | Expected | Result |
|---|-------|----------|--------|
| AT1 | Recruiter: "Create a job posting" with valid data, publish. Then job seeker: search the job title. | The posting is in "My postings" and in job search. | [ ] |
| AT2 | Recruiter: create a posting with a past deadline, then another with salary max lower than min. | A red message appears under the deadline field, then under the maximum salary field. Nothing is saved. | [ ] |
| AT3 | Job seeker applies to the posting. Recruiter: edit the title and description, save. | Job search and the applicants page show the new text. The application is still listed. | [ ] |
| AT4 | Recruiter: archive the posting that has an application. | It disappears from job search, appears under Archived, and its applicant is still listed. | [ ] |
| AT5 | Recruiter: on the applicants page, shortlist a candidate, then combine a status, a date range and "shortlisted only". | Only candidates matching all three are shown. | [ ] |
| AT6 | Log in as another recruiter and open the first recruiter's applicants page URL. | A "You can only view applicants for your own postings." message, no data. | [ ] |
| AT7 | Recruiter: change a candidate's status to Interview. Job seeker: open the notification bell and the application timeline. | A notification arrives and the history shows the new status with its date. | [ ] |

## Notes

- Editing a posting whose deadline has already passed is allowed as long as the deadline itself is not changed, so the text of an old posting that has applications can still be corrected.
- Validation messages come from the server (`errors` per field), so the rules cannot be bypassed from the browser.