# Static analysis: baseline

Tool: **oxlint** (already used by the frontend CI step; added to the backend in Sprint 4 with `server/.oxlintrc.json`: correctness = error, suspicious = warn). Date of the scan: December 3, 2026, on the code as it stood after the team's Sprint 4 branches were merged and before the cleanup.

## Frontend (`pages/`, existing rules)
**18 warnings, 0 errors.**

| Finding | Count | Files |
| --- | --- | --- |
| Catch parameter caught but never used (`no-unused-vars`) | 12 | JobSearchPage (3), ApplyModal (2), SavedJobsPage (2), NotificationBell, RegistrationPage, RecruiterRegistration, LoginPage, RecruiterLoginPage |
| setState called directly inside an effect (`set-state-in-effect`) | 4 | JobSearchPage, SavedJobsPage, RecommendedJobs, NotificationBell |
| Missing hook dependencies (`exhaustive-deps`) | 2 | JobSearchPage, SavedJobsPage |

## Backend (`server/`)
**18 findings: 13 errors, 5 warnings.**

| Finding | Count |
| --- | --- |
| Unused catch parameter or variable (`no-unused-vars`) | 13 (error) |
| Async Express handler (`no-async-endpoint-handlers`) | 4 (warning) |
| Variable shadowing in `routes/auth.js` (`no-shadow`) | 1 (warning) |

## Dependencies (`npm audit`)
- `server/`: 3 vulnerabilities (1 critical `cross-spawn`, 1 high `body-parser`, 1 moderate `qs`).
- `pages/`: 4 high (`vite`, `react-router`, `react-router-dom`, `source-map-js`).

## CodeQL
The workflow (`.github/workflows/codeql.yml`) runs on GitHub, not locally. After its first run on `main`, add the alert count here and triage each alert as *fixed*, *false positive* or *accepted* in `final.md`.
