# Demo showcase: features to show

## Before the demo (10 minutes, do it tonight)
1. `cd server && cp .env.example .env`, then set `SESSION_SECRET` (any long random text) and `GEMINI_API_KEY`. Without the key the AI parts only show their fallback or error.
2. Terminal 1: `cd server && npm install && npm start` (port 3000). Terminal 2: `cd pages && npm install && npm run dev` (port 5173).
3. Make **two accounts you know the passwords of**: one job seeker (`/signup`) and one recruiter (`/recruiter/register`). The passwords in the seed data are not documented. Signing up live also shows the new password rules.
4. As the seeker: upload a **PDF or DOCX** resume with real text in the profile (needed for both AI features), and add a few skills.
5. As the recruiter: post one job, so you have a fresh posting. The three seed jobs are open until 2027-01-31 (their old deadline of 2026-12-01 has already passed, which would block every application).
6. Click through everything once in the browser. The new recruiter analytics section and the password hint were only verified through the API, tests and the build, not in a browser.
7. Keep the Gemini key's quota in mind: the app allows 10 AI requests per user per hour (`AI_RATE_LIMIT` / `AI_RATE_WINDOW_MS`).

## Suggested order (about 8 to 10 minutes)

### 1. Accounts and security (1 min)
- **Sign up with a weak password** (`12345678`, then `password1`): clear messages. Then a good one (`Demo2026pass`).
- Log in as the recruiter in one browser and the seeker in a private window, so both sides are live at once.
- Optional: enter a wrong password 6 times to show the "too many failed attempts" lock.

### 2. Recruiter: postings and analytics (2 min) — `/recruiter/jobs`
- **New posting** with a past deadline: refused with a clear message (the date picker also blocks past dates).
- Create a posting with a valid deadline.
- **Hiring analytics** at the top of the list: totals, pipeline by status, applications per week (switch 4 / 12 weeks). It is empty until someone applies, so show it again after step 3.
- Edit, close, reopen and archive a posting.

### 3. Job seeker: find and apply (2 min) — `/jobs`
- Search by **company name**, then combine keyword + location + type + minimum salary; show pagination and **Clear filters**.
- Open a job, **save it** (`/saved-jobs`), **apply** with a resume and a cover note. Try applying twice: refused.
- `/applications`: dashboard statistics, applications-per-week chart.

### 4. Recruiter: manage applicants (1.5 min) — `/recruiter/jobs/:id/applicants`
- Open the new applicant, view the resume, **shortlist**, add a private note.
- Change status to Under Review, then **schedule an interview**.
- Go back to the list: the **analytics pipeline has changed**.

### 5. Seeker: updates and interview (1 min)
- Notification bell: status change and interview invitation.
- Accept the interview, **add it to a calendar** (.ics), open the **status timeline** on the application.

### 6. AI features (2 min)
- `/profile` → **Resume feedback**: pick a resume and optionally an open job. Show the three groups, the "AI-generated" label, the "can be wrong" notice and the saved result reopening without another AI call.
- `/recommended` → **Recommended jobs**: match level and reason for each job, "AI-generated" label and notice. If the AI is unreachable, point out the keyword fallback notice instead.

## Full feature list (for the "what we built" slide)

**Accounts and security**
- Job seeker and recruiter accounts, Argon2id password hashing
- Password rules (letter + number, common passwords blocked) in the form and on the server
- Login throttling (5 failures per 10 minutes)
- Sessions survive a server restart (saved in `server/sessions/`)
- Role and ownership checks on every route

**Job seeker**
- Profile with several named resumes (PDF, DOC, DOCX)
- Job search: keyword (title, company, description), location, type, minimum salary, pagination, clear filters
- Job details, saved jobs, apply, withdraw
- Applications dashboard with statistics, weekly chart, status timeline, private notes
- Interview responses (accept, decline, propose a time) and calendar export
- Notifications: status changes, interview invitation, deadline, follow-up (14 days) and interview (24 hours) reminders, now created by a background timer
- AI resume feedback (general or for one job, saved per resume)
- AI recommended jobs with match level, reasons and a keyword fallback

**Recruiter**
- Create, edit, close, reopen, archive postings; deadline validation
- Applicant list with filters, resume viewing, shortlist, private notes, status changes with history
- Interview scheduling
- Hiring analytics: pipeline by status and applications per week

**Engineering quality**
- 235 backend and 61 frontend automated tests; line coverage 94% backend, 100% frontend
- CI on every push: backend and frontend lint, tests with a 70% coverage gate, build, dependency audit, coverage report upload; CodeQL workflow
- AI safety: prompt-injection fencing, schema-checked output, no account details in prompts, hourly limits, "AI-generated" labels
- Documentation: README, AI docs and validation report, recruiter acceptance run, reminders, coding standards, static-analysis baseline and final report, meeting minutes

## If something goes wrong
| Symptom | Likely cause |
| --- | --- |
| AI feedback says "not available" | `GEMINI_API_KEY` is empty or not loaded; restart the server after editing `.env` |
| Recommended jobs shows a "keyword" notice | The AI call failed or timed out; this is the designed fallback |
| "You have reached the limit of 10 AI requests per hour" | Hourly limit; restart the server to clear it (it is kept in memory) |
| Everyone logged out | `SESSION_SECRET` changed between runs; keep the same value in `server/.env` |
| "Too many failed login attempts" | Wait 10 minutes or restart the server |
| Cannot apply to a seed job | Its deadline passed; post a fresh job as the recruiter |
