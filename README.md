# CareerConnect

[![CareerConnect CI](https://github.com/moussamarc100/CareerConnect/actions/workflows/ci.yml/badge.svg)](https://github.com/moussamarc100/CareerConnect/actions/workflows/ci.yml)

SOEN 341 — Software Process Team Project, Fall 2026.

## Project wiki

Documentation (architecture, setup, features, process) is in the [project Wiki](https://github.com/moussamarc100/CareerConnect/wiki).

## Problem and proposed solution

Job seekers often track opportunities, resumes, and application updates across several tools. CareerConnect is a web application intended to centralize these activities and allow recruiters to manage job postings.

## Current status

Sprint 1 is complete. The technology stack is confirmed. The Express backend, JSON data storage, signup/login for employee and employer accounts, profile pages, and resume upload are implemented and tested.

## Proposed features

- Registration, authentication, and profile management.
- Resume upload and management.
- Recruiter job posting management.
- Job search and filtering, application submission, and saved jobs.
- Application statuses: Applied, Interview, Offered, Rejected.
- Application history dashboard and deadline notifications/reminders.
- At least one Generative AI feature; the team will select its scope.
- One additional original feature to be proposed by the team.

## Sprint 1

Demo: registration/login, profile management, and resume upload.

- [ ] Add all five team members as collaborators.
- [ ] Confirm technologies and document how to run the application.
- [ ] Create the project board, labels, and at least 15 user-story issues with associated tasks.
- [ ] Complete and log the required activity generating 10 AI user stories.
- [ ] Hold separate team brainstorming and document original team ideas.
- [ ] Assign tasks, estimates, priorities, and target dates; document capacity and risks.
- [ ] Complete the Sprint 1 work plan (Appendix A).
- [ ] Implement, test, and demonstrate two basic features.
- [ ] Complete meeting minutes, individual contribution records, and personal AI-log PDFs.
- [ ] Prepare the submission document and verify instructor/TA repository access.

## Team and technologies

Team members:
- Marc Moussa 
- Wiame Essalahia 
- Harsh Shewraj 
- Yasmeen Shelkh
- Chaymae Yartaoui 

Technologies: React (frontend), Node.js with Express (backend), JSON files (data storage). Passwords are hashed with Argon2id.

## Getting started

1. Clone the repository.
2. Backend: cd server, npm install, node index.js
3. Frontend: cd career-connect, npm install, npm run dev
4. Tests: node server/utils/tests/database.test.js

## Repository organization

* `career-connect/`: React frontend application. (old prototype)
* `pages/`: frontend pages.
* `server/`: Express backend. Includes `utils/` for the JSON storage functions and `data/` for the JSON data files.
* `AI_Log/<member-name>/`: each member's AI evidence and sprint PDF reports.

These folders will be added as their first files are created.

## Proposed workflow

Create an issue before starting work, use a short-lived task branch, and open a pull request linked to the issue. Request another team member's review before merging into `main`.

**Definition of Ready:** the issue has a clear purpose, acceptance criteria, an owner, an estimate, and identified dependencies.

**Definition of Done:** acceptance criteria are met, relevant checks pass, another member has reviewed the work, documentation and AI logs are updated, and the change is merged.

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

GitHub Actions runs **CareerConnect CI** on every push and every pull request (and on demand with **Run workflow**). The workflow is `.github/workflows/ci.yml`. Its stages, in order:

| Stage | Command | Fails when |
| --- | --- | --- |
| Install backend | `npm ci` in `server/` | the lockfile and `package.json` disagree |
| Backend tests + coverage | `npm run test:coverage` in `server/` | a test fails or line coverage is under 70% |
| Install frontend | `npm ci` in `pages/` | same as above |
| Static analysis | `npm run lint` in `pages/` (oxlint) | a lint error is found (warnings only print) |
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
