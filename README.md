# CareerConnect

SOEN 341 — Software Process Team Project, Fall 2026.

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
3. Frontend: cd client, npm install, npm run dev
4. Tests: node server/utils/tests/database.test.js

## Proposed repository organization

- `src/`: application source code.
- `tests/`: automated tests.
- `docs/`: requirements, architecture, team workflow, and contribution records.
- `minutes/`: meeting attendance, decisions, and action items.
- `AI_Log/<member-name>/`: each member's AI evidence and sprint PDF reports.
- `sprints/sprint-1/`: sprint plan, work-plan table, and deliverables.

These folders will be added as their first files are created.

## Proposed workflow

Create an issue before starting work, use a short-lived task branch, and open a pull request linked to the issue. Request another team member's review before merging into `main`.

**Definition of Ready:** the issue has a clear purpose, acceptance criteria, an owner, an estimate, and identified dependencies.

**Definition of Done:** acceptance criteria are met, relevant checks pass, another member has reviewed the work, documentation and AI logs are updated, and the change is merged.

## AI use and original contributions

This initial README was drafted with AI assistance and requires team review. Record accepted, modified, and rejected AI outputs with evidence and validation. Do not describe suggested workflows as completed reviews or meetings.

### Team-Generated User Stories and Features

The team's own user stories (US-11 to US-15) and the AI-generated ones (US-01 to US-10) are all documented as GitHub Issues in this repository (see the Issues tab). Each issue includes the story, acceptance criteria, and tasks, and is labeled "user-story".
US-01 to US-10 were generated with AI and logged in each member's AI log. US-11 to US-15 were written by the team based on features we discussed and decided together.

## Repository

https://github.com/moussamarc100/CareerConnect
