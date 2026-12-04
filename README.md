# CareerConnect

[![CareerConnect CI](https://github.com/moussamarc100/CareerConnect/actions/workflows/ci.yml/badge.svg)](https://github.com/moussamarc100/CareerConnect/actions/workflows/ci.yml)

SOEN 341 — Software Process Team Project, Fall 2026.

CareerConnect is a web application that brings a job seeker's job search into one place (profile, resumes, job search, applications, reminders) and lets recruiters post jobs and manage applicants.

Documentation: this README, the [`docs/`](docs/) folder, and the [project Wiki](https://github.com/moussamarc100/CareerConnect/wiki).

## Current status (Sprint 4)

**Job seekers**
- Sign up and log in; profile with several named resumes; resume upload (PDF, DOC, DOCX).
- Job search with keyword (title, company, description), location, type and minimum salary filters, paginated.
- Job details, saved jobs, apply with a resume and cover note, withdraw an application.
- Applications dashboard with statistics, a weekly chart and a status timeline for each application.
- Notifications: status changes, interview invitations, deadline, follow-up and interview reminders.
- Interviews: accept, decline or propose another time; add to a calendar (.ics).
- **AI:** resume feedback (optionally for one job) and AI-recommended jobs. See [docs/ai](docs/ai/).

**Recruiters**
- Post, edit, close, reopen and archive job postings (deadlines cannot be in the past).
- Applicant lists with filters, shortlist, private notes, status changes and resume viewing.
- Schedule interviews.
- **Hiring analytics:** pipeline by status and applications received per week.

**Security and quality**
- Argon2id password hashes, password rules (8+ characters, a letter and a number), login throttling, sessions that survive a server restart, role and ownership checks on every route.
- CI on every push: backend and frontend lint, tests with a coverage gate, build, dependency audit. CodeQL runs on GitHub. See [docs/coding-standards.md](docs/coding-standards.md) and [docs/static-analysis](docs/static-analysis/).

## Technologies
React + Vite (frontend, `pages/`), Node.js + Express (backend, `server/`), JSON files for storage (`server/data/`), Gemini API for the AI features.

## Getting started
Requires Node.js 22 or newer.

```bash
# 1. Backend
cd server
cp .env.example .env        # then fill in SESSION_SECRET (and GEMINI_API_KEY for the AI features)
npm install
npm start                   # http://localhost:3000

# 2. Frontend (second terminal)
cd pages
npm install
npm run dev                 # http://localhost:5173, proxies /api to the backend
```

Generate a session secret with:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Without `GEMINI_API_KEY` the app still works: resume feedback shows a friendly error and job recommendations use a keyword fallback.

### Checks
```bash
cd server && npm run lint && npm run test:coverage
cd pages  && npm run lint && npm test && npm run build
```

### Environment variables (`server/.env`)
| Variable | Purpose | Default |
| --- | --- | --- |
| `SESSION_SECRET` | Signs session cookies | development secret + warning |
| `GEMINI_API_KEY` | Enables the AI features | none |
| `GEMINI_MODEL` | Model name (full name, e.g. `gemini-3.5-flash-lite`) | `gemini-3.5-flash-lite` |
| `REMINDER_INTERVAL_MS` | How often reminders are re-checked | 1 hour |
| `AI_RATE_LIMIT` / `AI_RATE_WINDOW_MS` | AI requests per user per window | 10 per hour |

## Repository organization
- `server/`: Express backend (`routes/`, `middleware/`, `utils/`, `data/`, `tests/`); login sessions are saved in `server/sessions/` (git-ignored)
- `pages/`: React frontend (`src/`, `tests/`)
- `docs/`: [AI docs](docs/ai/), [reminders](docs/reminders.md), [coding standards](docs/coding-standards.md), [static analysis](docs/static-analysis/), [process](docs/process/), [recruiter acceptance run](docs/recruiter-workflow-acceptance-run.md), test notes
- `AI_Log/<member>/` and `Contribution_Logs/`: personal AI evidence and contribution records
- `Meeting_Minutes/`: minutes for each sprint
- `.github/`: CI, CodeQL and the pull request template

## Workflow
Create an issue before starting work, use a short-lived branch, and open a pull request linked to the issue using the template. A teammate reviews before merging into `main`.

**Definition of Ready:** clear purpose, acceptance criteria, owner, estimate, dependencies identified.

**Definition of Done:** acceptance criteria met, tests and CI pass, reviewed by another member, documentation and AI logs updated, merged.

Steps that must be done by an admin on GitHub (branch protection, code scanning, status badge) are in [docs/process/manual-github-steps.md](docs/process/manual-github-steps.md).

## Team
Marc Moussa, Wiame Essalahia, Harsh Shewraj, Yasmeen Shelkh, Chaymae Yartaoui.

## AI use and original contributions

This initial README was drafted with AI assistance and requires team review. Record accepted, modified, and rejected AI outputs with evidence and validation. Do not describe suggested workflows as completed reviews or meetings.

### Team-Generated User Stories and Features

The full stories, acceptance criteria and tasks are documented as GitHub Issues (see the Issues tab, label "team-generated").

* US-11: Private notes on applications. Keeps contact names and interview questions in one place instead of several tools.
* US-12: Follow-up reminders for unanswered applications. Helps job seekers follow up on applications that never got a reply.
* US-13: Multiple named resumes. Lets job seekers tailor their resume to each job.
* US-14: Shortlist and private notes for candidates. Helps recruiters compare applicants when a job receives many applications.
* US-15: Withdraw an application. Gives users control over applications sent by mistake and saves recruiters' time.

The user stories US-01 to US-10 were generated with AI and are kept separate (label "ai-generated").

## Repository

https://github.com/moussamarc100/CareerConnect

## Continuous integration

[![CareerConnect CI](https://github.com/moussamarc100/CareerConnect/actions/workflows/ci.yml/badge.svg)](https://github.com/moussamarc100/CareerConnect/actions/workflows/ci.yml)

A separate **CodeQL** workflow (`.github/workflows/codeql.yml`) scans for security problems on pushes and pull requests to `main`.

GitHub Actions runs **CareerConnect CI** on every push and every pull request (and on demand with **Run workflow**). The workflow is `.github/workflows/ci.yml`. Its stages, in order:

| Stage | Command | Fails when |
| --- | --- | --- |
| Install backend | `npm ci` in `server/` | the lockfile and `package.json` disagree |
| Backend tests + coverage | `npm run test:coverage` in `server/` | a test fails or line coverage is under 70% |
| Install frontend | `npm ci` in `pages/` | same as above |
| Static analysis (backend) | `npm run lint` in `server/` (oxlint) | a lint error is found (warnings only print) |
| Dependency audit | `npm audit --audit-level=high` in `server/` and `pages/` | a known high or critical vulnerability is found |
| Static analysis (frontend) | `npm run lint` in `pages/` (oxlint) | a lint error is found (warnings only print) |
| Frontend tests + coverage | `npm run test:coverage` in `pages/` | a test fails or line coverage is under 70% |
| Build | `npm run build` in `pages/` (Vite) | the app does not compile |
| Coverage artifact | upload of both `coverage/lcov.info` files | never (kept 30 days, even on a failed run) |

The AI client is mocked in every test, so the pipeline needs no `GEMINI_API_KEY` and never calls Gemini.

### Run the same checks locally

From the repository root, exactly what CI runs:

```bash
npm ci --prefix server
npm run test:coverage --prefix server
npm ci --prefix pages
npm run lint --prefix pages
npm run test:coverage --prefix pages
npm run build --prefix pages
```

Faster variants while developing:

```bash
npm test --prefix server                       # all backend tests, no coverage table
npm test --prefix pages                        # all frontend tests
node --test server/tests/auth.test.js          # one backend test file
node --test pages/tests/groupByWeek.test.js    # one frontend test file
```

The coverage table is printed at the end of each `test:coverage` run; the lcov file lands in `server/coverage/` or `pages/coverage/` (both ignored by git).

### Reading a run

Open the **Actions** tab, pick **CareerConnect CI** and a run. Green means every stage passed. On a red run, open the failed step to read the assertion or lint error, fix it, push again. Pull requests show the same result in their merge box; the team merges only when it is green.
