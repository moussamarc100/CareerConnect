# Sprint 4 Contribution Log - Harsh Shewraj

Repository: https://github.com/moussamarc100/CareerConnect

Issue numbers follow the Sprint 4 stories: US#01-SP4 is #90, so US#07-SP4 is #96 and US#12-SP4 is #101.

| Activity | Time spent | Links |
|---|---|---|
| Sprint 4 planning: wrote the Sprint 4 stories US#01-SP4 to US#12-SP4 with acceptance criteria, acceptance tests, tasks and estimates, and created the issues | 3.0 h | Issues #90 to #101 |
| US#09-SP4 Recruiter analytics: `GET /api/jobs/mine/stats` (pipeline by status across all postings, applications received per week, 4 to 52 week range, recruiter-only), `recruiterStats.js`, "Hiring analytics" section on the recruiter dashboard (totals, pipeline, weekly bar chart, empty state), `recruiterStats.test.js` and `recruiterAnalytics.test.js`, testing | 6.5 h | Issue #98, PR: FILL IN, commit: FILL IN |
| US#08-SP4 Scheduled reminders: `scheduler.js` runs the deadline, follow-up and interview-reminder checks at startup and every hour, one failing check does not stop the others, wired into `index.js`, `docs/reminders.md`, `scheduler.test.js` (injected clock, no duplicates, rescheduled interviews, withdrawn applications), testing | 3.0 h | Issue #97, PR: FILL IN, commit: FILL IN |
| US#07-SP4 Recruiter dashboard: rejected impossible deadlines such as 2099-02-30 (calendar-date check), moved the seed job deadlines that had already expired so applying works in the demo, `postingCalendarDates.test.js`, testing | 1.5 h | Issue #96, PR: FILL IN, commit: FILL IN |
| US#11-SP4 Static analysis: added oxlint to the backend (`.oxlintrc.json`, `npm run lint`), fixed 13 backend errors and 12 frontend warnings, CodeQL workflow, `npm audit fix` for both apps (7 vulnerabilities to 0), `docs/static-analysis/baseline.md` and `final.md`, `docs/coding-standards.md` | 5.0 h | Issue #100, PR: FILL IN, commit: FILL IN |
| US#10-SP4 Test coverage and CI: end-to-end recruiter-to-seeker test (`recruiterFlow.test.js`), checked coverage against the 70% gate, added backend lint and `npm audit` steps to `ci.yml` | 3.0 h | Issue #99, PR: FILL IN, commit: FILL IN |
| US#12-SP4 Repository and documentation: refreshed the README (current status, setup, environment variables, folder layout), pull request template, `docs/process/manual-github-steps.md` | 2.5 h | Issue #101, PR: FILL IN, commit: FILL IN |
| Merging with the team's Sprint 4 branches: compared the two versions, kept the team's implementations, fixed the lost "Passwords do not match" check on recruiter signup, ran all tests, lint, build and a server smoke test, `docs/sprint4-merge-notes.md` | 2.5 h | PR: FILL IN |
| Team meetings and sprint review | 2.0 h | `Meeting_Minutes/Sprint4_Meeting_Minutes.md` |

**Total: 29.0 h**

AI assistance for this sprint is documented in `AI_Log/Harsh/`.
