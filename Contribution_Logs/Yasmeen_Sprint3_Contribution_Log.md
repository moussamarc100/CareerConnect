# Sprint 3 Contribution Log - Yasmeen Sheikh

Repository: https://github.com/moussamarc100/CareerConnect

| Activity | Time spent | Links |
| --- | --- | --- |
| US-21 Application counts: `GET /api/jobs/mine` returns `applicationCount` and `appliedCount` (withdrawn not counted), counts shown on each posting card, testing | 2 h | [Issue #64](https://github.com/moussamarc100/CareerConnect/issues/64), [PR #87](https://github.com/moussamarc100/CareerConnect/pull/87), [commit 360336d](https://github.com/moussamarc100/CareerConnect/commit/360336d) |
| US-20 Archive and reopen postings: `PATCH /api/jobs/:id/archive` and `/reopen` (owner only, 403 otherwise), archived postings hidden from job search, Active/Archived tabs with Archive and Reopen buttons, closed postings can be reopened, testing | 2.5 h | [Issue #63](https://github.com/moussamarc100/CareerConnect/issues/63), [PR #88](https://github.com/moussamarc100/CareerConnect/pull/88), [commit 5409f5c](https://github.com/moussamarc100/CareerConnect/commit/5409f5c) |
| US-22 Filter applicants by date: from/to date range and Newest/Oldest sort on the applicants page, combined with the status and shortlist filters, filter logic in `applicantFilters.js`, testing | 1.5 h | [Issue #65](https://github.com/moussamarc100/CareerConnect/issues/65), [PR #86](https://github.com/moussamarc100/CareerConnect/pull/86), [commit dc2ad66](https://github.com/moussamarc100/CareerConnect/commit/dc2ad66) |
| Testing: one automated test per acceptance test (AT-20.1 to AT-22.4, 12 tests), manual browser checks of every acceptance test, `npm test` in `server` and `pages`, confirmed the tests pass in the CI pipeline | 2 h | [commit 98bd06d](https://github.com/moussamarc100/CareerConnect/commit/98bd06d), [commit 4bb6012](https://github.com/moussamarc100/CareerConnect/commit/4bb6012), [commit 8e274cb](https://github.com/moussamarc100/CareerConnect/commit/8e274cb) |
| Documentation: Sprint 3 AI usage log | 0.5 h | |

**Total: 8.5 h**

AI assistance for this sprint is documented in `AI_Log/Yasmeen/` (Sprint 3 PDF).
