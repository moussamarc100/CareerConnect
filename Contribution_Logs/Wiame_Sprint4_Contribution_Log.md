# Contribution Log - Wiame Essalahia - Sprint 4

Repository: https://github.com/moussamarc100/CareerConnect

## Summary

| Story | Issue | Pull request | Commits | Hours |
|-------|-------|--------------|---------|-------|
| US#04-SP4 Authentication and session hardening | [#93](https://github.com/moussamarc100/CareerConnect/issues/93) | [#112](https://github.com/moussamarc100/CareerConnect/pull/112) | [cd2338b](https://github.com/moussamarc100/CareerConnect/commit/cd2338b) | 3 |
| Recruiter workspace: manage postings and review candidates | [#96](https://github.com/moussamarc100/CareerConnect/issues/96) | [#113](https://github.com/moussamarc100/CareerConnect/pull/113) | [d9af094](https://github.com/moussamarc100/CareerConnect/commit/d9af094), [bd5b2cf](https://github.com/moussamarc100/CareerConnect/commit/bd5b2cf) | 3 |
| Analytics for job seekers and recruiters | #__ | [#114](https://github.com/moussamarc100/CareerConnect/pull/114) | [466bebc](https://github.com/moussamarc100/CareerConnect/commit/466bebc) | 2 |
| Sprint 4 summary report | - | - | - | 2 |
| **Total** | | | | **10** |

## Descriptions

**Authentication and session hardening (#93, PR #112).** The session secret now comes from the environment (documented in `server/.env.example`), and sessions are saved on disk so users stay logged in after a restart. A login limiter blocks an email after 5 failed attempts in 10 minutes (429 with Retry-After), and passwords need a letter and a number on the server and in both registration forms. I reviewed every route (all require a login except signup, login and logout) and added tests for the limiter, the session lifecycle (logout and the old cookie), the password rule, duplicate emails and role access.

**Recruiter workspace (#96, PR #113).** Posting validation now returns one message per field and refuses past deadlines, while editing a posting that already has applications keeps them intact. The posting form shows each message under its field. I added a test for the status, date and shortlist filters used together, tests for creating, validating and editing postings, and an acceptance run of the recruiter flow in `docs/recruiter-workflow-acceptance-run.md`. Commit bd5b2cf fixes a missing `/>` found while testing the recruiter registration page.

**Analytics (PR #114).** A new route `GET /api/jobs/mine/stats` gives a recruiter the pipeline (Applied, Under Review, Interview, Offered, Rejected) across all their postings, and the dates applications arrived. The postings page shows it with a weekly chart for 4 or 12 weeks and an empty state. The numbers reuse `applicationStats.js` and the chart reuses `groupByWeek.js`. Tests check the totals, that a status change shows up, and that a recruiter never sees another recruiter's data.

**Sprint 4 summary report.** I wrote the team's Sprint 4 summary report from the repository history, the CI configuration and the meeting minutes, following the required sections, including the new "Quality and Maintenance Work" section.
