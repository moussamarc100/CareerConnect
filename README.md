# CareerConnect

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


## Continuous integration (Sprint 2)

GitHub Actions runs **CareerConnect CI** whenever someone pushes a branch or opens/updates a pull request. It installs dependencies, runs the backend and frontend tests, and builds the React frontend using Node.js 24. The workflow is in `.github/workflows/ci.yml`.

The backend command `npm test` automatically discovers Node test files, including the database, withdrawal, and shortlist tests. Frontend `npm test` covers weekly grouping, notification actions and simulated dashboard interactions. The frontend build checks whether the app can compile; it does not replace testing buttons and pages in a browser.

To see the result, open this repository's **Actions** tab, select **CareerConnect CI**, and open a run. A green check means all steps passed. If it fails, open the red step to read the error, fix the code, and push again. Pull requests also show these results in their checks. The workflow does not merge code or deploy the website, and making passing checks mandatory requires a separate repository rule.

Run the same checks locally from the repository root:

```bash
npm ci --prefix server
npm test --prefix server
npm test --prefix pages
npm ci --prefix pages
npm run build --prefix pages
```

For the Sprint 2 demo, show the workflow file, a successful run in Actions, and the test/build output inside that run. After this workflow is merged into the default branch, **Run workflow** in Actions can start a manual run too.
