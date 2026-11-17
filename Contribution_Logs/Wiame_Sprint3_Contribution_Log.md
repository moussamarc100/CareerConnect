# Sprint 3 Contribution Log - Wiame Essalahia

## User stories

| User story | Issue | Pull request | Hours |
|---|---|---|---|
| US-23: Review a candidate's full application before deciding | https://github.com/moussamarc100/CareerConnect/issues/66 | #__ | __ h |
| US-24: See my application statistics on the dashboard | https://github.com/moussamarc100/CareerConnect/issues/67 | #__ | __ h |

**Total: __ h**

## US-23 - Candidate detail view (recruiter)
- Added `coverNote` to the applicants API response and a shared `buildApplicant` function (`server/routes/jobs.js`).
- Added route `GET /api/jobs/:id/applications/:applicationId` (403 for another recruiter's posting, 404 for a withdrawn or unknown application).
- Built the candidate detail page `CandidateDetail.jsx` (profile, resume link, cover note, status history, shortlist, private notes, status update) and linked it from `ApplicantsTable.jsx` with a new route in `App.jsx`.
- Reused `StatusDropdown`, `RecruiterNotes` and the existing status, shortlist and notes routes.
- Wrote `server/tests/candidateDetail.test.js` (AT-23.1 to AT-23.4).

## US-24 - Application statistics (job seeker)
- Added `computeStats` (`server/utils/applicationStats.js`): total, interviews, offers, rejections and response rate, withdrawn applications excluded.
- Added route `GET /api/applications/me/stats` (job seekers only, own applications only).
- Added the `StatsCards.tsx` component, its CSS, and one line in `ApplicationsDashboard.tsx` (empty state with a "Start applying" link to /jobs).
- Wrote `server/tests/stats.test.js` (AT-24.1 to AT-24.4).

## Documentation
- Sprint 3 AI usage log (`AI_Log/Wiame/`).
- Sprint 3 contribution log (this file).
- Contribution to the Sprint 3 summary report.
