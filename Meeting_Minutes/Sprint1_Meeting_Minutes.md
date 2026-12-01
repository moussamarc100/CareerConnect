# CareerConnect Meeting Minutes – Sprint 1

Repository: https://github.com/moussamarc100/CareerConnect

Issue and pull request numbers refer to the repository above.

## Week 1 (Oct 5 – Oct 9): Closing Sprint 1

### Meeting 1 — Monday, October 5, 2026

**Duration:** 60 minutes · **Attendance:** Moussa Marc, Harsh, Wiame Essalahia, Chaymae Yartaoui, Yasmeen Shelkh (5/5)

**Purpose:** Review the Sprint 1 work already merged and decide how to record it on the issue board.

**Discussion:**

- Reviewed the Sprint 1 code merged between Sep 24 and Oct 1: JSON database (PR #2), Express backend (PR #3), login and registration pages (PRs #4, #5), signup/login with Argon2id and sessions (PR #6), the requireLogin check (PR #22), the profile API (PR #24) and account-type links (PR #30).

- Confirmed the JSON database (#1) will remain the storage layer for this phase.

- Noted that the Sprint 1 stories US-11 to US-15 (employer profile, account type selection, secure password storage, reliable data storage, logout) were already closed on Sep 28.

- Decided to record the Sprint 1 work as small task issues linked to the stories so each member’s contribution is visible.

**Updates and assignments:**

| Member           | Update / assignment                                                                                                                                                   |
|------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Moussa Marc      | Express backend and health endpoint (#31, PR #3); signup validation with Argon2id (#32) and login, sessions and logout (#33) (PR #6)                                |
| Wiame Essalahia  | JSON database with read/write functions and tests (#1, #38, PR #2); created and labelled user stories US-01 to US-15 (#7–#29) with priorities and sprint milestones |
| Harsh            | Job-seeker and recruiter profile pages and profile management UI (#40); resume upload section on the job-seeker profile (#43)                                                                                                |
| Chaymae Yartaoui | Login page and login/registration pages for job seekers and recruiters (#39, PRs #4 and #5)                                                                         |
| Yasmeen Shelkh   | Profile API with validation (#41, PR #24)                                                                                               |

### Meeting 2 — Wednesday, October 7, 2026

**Duration:** 45 minutes · **Attendance:** 5/5

**Purpose:** Check that authentication and profiles work end to end.

**Discussion:**

- Signup, login, sessions and logout work; the reusable requireLogin middleware (PR #22) protects private pages.

- Reviewed the redirects after login so job seekers and recruiters land on the right profile page.

- Wiame raised that each story needs clear acceptance criteria so the team knows when to close it.

**Updates and assignments:**

| Member           | Update / assignment                                                                                                                                               |
|------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Moussa Marc      | Connected the job-seeker and employer signup/login forms to the backend (#35); requireLogin middleware (#36, PR #22)                                             |
| Wiame Essalahia  | Added acceptance criteria to the Sprint 1 stories; tracked which issues block which stories; README updates                                                       |
| Harsh            | Login redirect to the profile page; replaced hard-coded profile data with database values; resume upload on the profile page (#43); recruiter profile page bug fix                                         |
| Chaymae Yartaoui | Checked the login and registration pages against the backend                                                                                                      |
| Yasmeen Shelkh   | Account-type links on the job-seeker and recruiter login/signup pages (#42, PR #30) |

### Meeting 3 — Friday, October 9, 2026

**Duration:** 55 minutes · **Attendance:** 5/5

**Purpose:** Sprint 1 review and wrap-up.

**Discussion:**

- Demoed the full flow: signup, login, profile pages, resume upload on the profile page, logout.

- Sprint 1 task issues #31–#44 were logged and closed on Oct 8, and US-01 to US-03 were closed the same day.

- Reviewed the Sprint 1 project document, README and AI logs before submission.

- Agreed on Sprint 2 scope: job posting, job search, applying and reviewing applicants.

**Updates and assignments:**

| Member           | Update / assignment                                                                                                                                                      |
|------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Moussa Marc      | Logged the Sprint 1 task issues (#31–#44); manual authentication testing (#34); Sprint 1 AI log (#37, PR #23); project overview and Sprint 1 setup checklist in the README |
| Wiame Essalahia  | Closed the completed Sprint 1 stories; README and the user stories US-01 to US-15 (#44); Sprint 1 AI log                                                                                                           |
| Harsh            | Sprint 1 details document (#44); profile page fixes; Sprint 1 AI log                                                                                                     |
| Chaymae Yartaoui | Demoed the login and registration pages; Sprint 1 AI log                                                                                                                 |
| Yasmeen Shelkh   | Demoed the profile API and account-type links; Sprint 1 AI log                                                                                                                |
