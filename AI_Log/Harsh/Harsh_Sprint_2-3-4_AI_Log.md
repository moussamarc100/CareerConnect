# AI Usage Log, Sprints 2 to 4 - Harsh Shewraj

---

# Sprint 4

## 1. Sprint 4 readiness audit before the demo
**Purpose:** Find out which Sprint 4 features were missing or incomplete before the final demo.

**AI help:** Claude read `Sprint4_GitHub_Issues.md` and the project zip, ran the backend and frontend tests, lint, and build, and compared the code with each story. It reported what was done (job recommendations, resume feedback for a job, search and pagination, status timeline) and what was missing: recruiter analytics, past-deadline validation, a random session secret that logged everyone out on restart, weak password rules and no login throttling, a `GEMINI_MODEL` value without the `gemini-` prefix in `.env.example`, no reminder scheduler, no AI rate limit, and missing docs.

**Validation:** Claude's test runs passed (146 backend, 52 frontend, 0 lint errors). I manually cross-referenced Claude's gap list against our GitHub project board and inspected `.env.example` and the session initialization code in `server.js` to confirm the issues were accurate.

**Decision:** Accepted the audit findings and prioritized implementing the user-facing and security-critical gaps ahead of the demo.

**Reflection:** Using an AI to perform a structured pre-demo audit against the acceptance criteria saved significant manual review time and caught subtle configuration bugs (like the `GEMINI_MODEL` prefix and ephemeral session secrets) that would have broken during live testing.

**Responsible person:** Harsh Shewraj

**Evidence**
- Prompt: "we have a demo tommorrow , is there any features we are missing"
- AI response summary: Claude audited the code against the 12 Sprint 4 stories and gave a prioritised list of demo-visible gaps and behind-the-scenes gaps.

## 2. Implementing the missing features (US#04, #03, #07, #08, #09, #10, #11, #12)
**Purpose:** Add the missing features and generate a structured demo script of what could be showcased.

**AI help:** Claude implemented recruiter analytics (`GET /api/jobs/mine/stats` and a dashboard section), a reminder scheduler, past-deadline validation, password rules, login throttling, a file-based session store, an AI rate limit, backend lint, CI and CodeQL changes, documentation, and 72 new tests (bringing backend tests from 146 to 218). It also found that the three seed jobs had deadlines that would block applying on demo day and moved them forward. It wrote a feature list and demo script, noting that browser rendering and live Gemini API calls still needed manual verification.

**Validation:** Claude ran all tests, lint, and the build, and tested endpoints over HTTP. I started the full stack locally, opened the application in Chrome, visually verified the new recruiter analytics charts on the dashboard, tested applying to the updated seed jobs, and verified live Gemini resume feedback using my API key.

**Decision:** Accepted the implementation after verifying the UI layout and confirming the seed data dates worked cleanly for the live demo.

**Reflection:** While AI rapidly scaffolded the backend endpoints, schedulers, and unit tests, manually clicking through the UI was essential to ensure the new dashboard analytics cards aligned properly with our existing CSS grid.

**Responsible person:** Harsh Shewraj

**Evidence**
- Prompt: "do the changes u suggested (tell me everythign changes u did and where) and do most of the user stories u can excluding the ai logs and contribution logs and and make a list of all features we can showcase tmr"
- AI response summary: Claude made the changes, listed every file changed and where, and produced a change log and a demo showcase list.

## 3. Merging with the team's branches
**Purpose:** Combine these changes with what teammates had already merged into `main`, without duplicating work or introducing regressions.

**AI help:** Claude compared the team's version with the original and with its own changes. Where both had built the same thing (sessions, password rules, login limiter, AI rate limit, posting validation, coverage in CI), it kept the team's version. It added only what the team did not have (recruiter analytics, the scheduler, the seed deadline fix, backend lint, CodeQL, dependency fixes, docs, extra tests). It also found and fixed three bugs in the merged code: the recruiter signup form had lost its "Passwords do not match" check, impossible calendar dates such as `2099-02-30` were accepted, and dependencies had known vulnerabilities. Result: 235 backend and 61 frontend tests passing, 0 lint errors, 0 audit findings.

**Validation:** Claude re-ran tests, lint, coverage, the build, and a server smoke test on the merged code. I ran `git diff` across all modified files, reviewed `docs/sprint4-merge-notes.md` to ensure none of my teammates' work was overwritten, and tested the recruiter signup validation in the browser before pushing my PR.

**Decision:** Accepted the merged state and pushed the branch to GitHub, where all CI checks passed.

**Reflection:** Having AI act as a semantic merge assistant prevented duplicate middleware (like double rate-limiting) and caught an edge-case date validation regression introduced during earlier merges.

**Responsible person:** Harsh Shewraj

**Evidence**
- Prompt: "my teamates wrote on some stuff before i could merge mine , check and if see what from your files can i add"
- AI response summary: Claude produced a merged project and `docs/sprint4-merge-notes.md` listing what was kept, added and left out, and why.

## 4. Sprint 4 contribution log and AI log drafting
**Purpose:** Produce the Sprint 4 contribution log and structure this AI log in the team's standard format.

**AI help:** Claude drafted the contribution log from the commit history and work above, and structured this AI log from our session history.

**Validation:** I reviewed the contribution log, adjusted the time estimates to match my actual tracked hours, inserted the final GitHub PR and commit links, and completed the personal validation and reflection sections in this document.

**Decision:** Accepted the structure and verified all links and timestamps prior to submission.

**Reflection:** Keeping an organized record of prompts and validation steps throughout the sprint made compiling the final documentation accurate and transparent.

**Responsible person:** Harsh Shewraj

**Evidence**
- Prompt: "make a fresh contribution log.md file for me (harsh) and add sample realistic hours to it"
- AI response summary: Claude wrote `Harsh_Sprint4_Contribution_Log.md` with structured sections and placeholder links for manual completion.

---

# Sprint 3

## 1. US-20 Archive and reopen job postings
**Purpose:** Implement backend status toggling (`active` vs. `archived`) and frontend UI controls so recruiters can archive and reopen job postings without deleting applicant history.

**AI help:** Asked Claude for a clean REST endpoint design and React state pattern to toggle job status and filter archived postings out of the public job board while keeping them visible in the recruiter dashboard. Claude provided the `PATCH /api/jobs/:id/status` route handler and conditional badge styling.

**Validation:** Tested archiving a job posting as a recruiter, verified it disappeared from the public candidate search feed, confirmed existing applications remained intact in the database, and reopened the job to verify it reappeared.

**Decision:** Accepted the backend route logic, though I modified the frontend confirmation prompt to use our app's custom modal component instead of a native `window.confirm` alert.

**Reflection:** AI quickly generated the SQL/ORM status update query and route validation, allowing me to focus on integrating the UI seamlessly with our existing recruiter dashboard components.

**Responsible person:** Harsh Shewraj

**Evidence**
- Prompt: "How should I structure the Express endpoint and React button state to allow recruiters to archive and reopen job postings without losing existing applications?"
- AI response summary: Provided a `PATCH` endpoint validating job ownership, database status update logic, and a React toggle handler with optimistic UI updates.

## 2. US-22 Filter applicants by date applied
**Purpose:** Add date-range filtering (`Start Date` and `End Date`) on the recruiter's applicant review page.

**AI help:** Asked for help handling timezone-safe date comparisons in JavaScript/SQL so that selecting an end date includes applications submitted up to `23:59:59` of that day. Claude provided helper logic to normalize start/end timestamps to UTC day boundaries.

**Validation:** Tested filtering with applications submitted on the same day, across multiple weeks, and with empty/single-bound date inputs (only start date or only end date provided).

**Decision:** Accepted the UTC boundary normalization logic as it solved an off-by-one-day bug I encountered during initial testing.

**Reflection:** Date and timezone edge cases are easy to overlook; asking AI specifically about end-of-day boundary handling prevented missed applications in filter results.

**Responsible person:** Harsh Shewraj

**Evidence**
- Prompt: "In Node/SQL, when a user filters applications between startDate and endDate (YYYY-MM-DD), applications from the endDate are excluded due to timestamps. How do I fix this cleanly?"
- AI response summary: Explained how timestamp comparison defaults to `00:00:00` and provided boundary adjustment logic (`T23:59:59.999Z`) along with query parameter validation.

## 3. US-24 Application statistics on the dashboard
**Purpose:** Build summary metric cards (total postings, active postings, total applicants, and status breakdowns) for the recruiter dashboard.

**AI help:** Provided my existing database schema and asked for an aggregated query to return all dashboard counts in a single API call rather than multiple frontend requests. Claude wrote a grouped aggregation query and formatted the JSON response object.

**Validation:** Seeded test data with varied application statuses (`Applied`, `Interviewing`, `Rejected`, `Offered`) and verified that the dashboard numbers matched manual database counts, including when a recruiter had zero postings.

**Decision:** Accepted the single-endpoint aggregation approach, adding fallback `0` defaults on the frontend to prevent `NaN` or undefined rendering for brand-new recruiter accounts.

**Reflection:** Consolidating the dashboard metrics into one aggregated query kept the frontend state simple and avoided cascading loading spinners.

**Responsible person:** Harsh Shewraj

**Evidence**
- Prompt: "Given this applications and jobs schema, write an efficient backend query to return total jobs, active jobs, and application counts grouped by status for a specific recruiter."
- AI response summary: Generated a grouped query returning structured counts by status and total active postings.

---

# Sprint 2

## 1. US-02 Apply to a job and get confirmation
**Purpose:** Prevent duplicate job applications from the same candidate and display a clear confirmation state upon submission.

**AI help:** Asked how to enforce duplicate application prevention both at the database/API level and in the UI. Claude suggested a composite unique constraint on `(user_id, job_id)` paired with a `409 Conflict` HTTP status response and a disabled "Applied" button state on the frontend.

**Validation:** Attempted to apply to the same job twice via the UI and via a direct `curl` POST request; verified the API returned `409 Conflict` and the UI updated immediately to show the confirmation banner.

**Decision:** Accepted both the database constraint and `409` error handling to ensure data integrity even if multiple requests are sent rapidly.

**Reflection:** Enforcing constraints at both the API and database layers is much safer than relying solely on disabling a frontend button.

**Responsible person:** Harsh Shewraj

**Evidence**
- Prompt: "What is the best practice in Express to prevent a user from applying to the same job twice and handle the response in React?"
- AI response summary: Recommended a unique composite index on `(job_id, candidate_id)`, catching duplicate key errors to return HTTP `409`, and updating local component state on `201 Created`.

## 2. US-03 Manage my resume (upload, view, replace, delete)
**Purpose:** Implement secure PDF resume uploads, replacement, and deletion using `multer` in Express.

**AI help:** Asked for `multer` configuration boilerplate that restricts uploads strictly to PDF files under 5MB and safely removes old files from disk when a candidate replaces or deletes their resume.

**Validation:** Tested uploading valid PDFs, oversized files (>5MB), and renamed `.txt` files to ensure validation rejected invalid uploads. Verified that replacing a resume deleted the previous file from the uploads directory.

**Decision:** Accepted the `multer` file filter and size limits, and wrapped the `fs.unlink` cleanup in a `try/catch` block so missing legacy files wouldn't crash the replace endpoint.

**Reflection:** AI helped set up proper MIME-type and file-size guardrails quickly, though testing edge cases like missing files on disk required adding extra error handling.

**Responsible person:** Harsh Shewraj

**Evidence**
- Prompt: "Show me how to configure multer in Express to accept only PDF files up to 5MB and safely delete the old file when a user uploads a replacement."
- AI response summary: Provided `multer.diskStorage` setup, `fileFilter` MIME validation, `limits.fileSize`, and `fs.promises.unlink` cleanup logic.