# CareerConnect Meeting Minutes – Sprint 2

Repository: https://github.com/moussamarc100/CareerConnect

Issue and pull request numbers refer to the repository above.

## Week 2 (Oct 13 – Oct 16): Sprint 2 planning

No meeting on Monday, October 12 (Thanksgiving); the team met Tuesday and Thursday instead.

### Meeting 4 — Tuesday, October 13, 2026

**Duration:** 60 minutes · **Attendance:** 5/5

**Purpose:** Plan Sprint 2 and agree on the backlog.

**Discussion:**

- Walked through the Sprint 2 stories prepared by Wiame.

- Confirmed US-01 (registration and login), US-02 (job seeker profile) and US-03 (resume upload) were closed on Oct 8 from Sprint 1 work.

- Ranked the remaining stories: US-05 job search and US-06 apply to a job as high priority; US-04 job posting, US-07 applicant review, US-08 history dashboard and US-09 saved jobs as medium.

- Confirmed the team-generated stories: US-11 private notes, US-12 follow-up reminders, US-13 multiple named resumes, US-14 shortlist and notes for candidates, US-15 withdraw an application.

**Updates and assignments:**

| Member           | Update / assignment                                                                                                                           |
|------------------|-----------------------------------------------------------------------------------------------------------------------------------------------|
| Moussa Marc      | US-14 shortlist and private recruiter notes and US-15 withdraw an application (#28, #29); Sprint 2 CI pipeline                               |
| Wiame Essalahia  | US-05 job search and filtering (#11); US-06 apply to a job (#12); US-11 private notes on applications (#25); keeps the story board up to date |
| Harsh            | US-08 application history dashboard (#14); US-13 multiple named resumes (#27)                                                                 |
| Chaymae Yartaoui | US-04 job posting management (#10); US-07 review applicants and update status (#13)                                                           |
| Yasmeen Shelkh   | US-09 saved jobs and deadline reminders (#15); US-12 follow-up reminders (#26)                                                                |

### Meeting 5 — Thursday, October 15, 2026

**Duration:** 45 minutes · **Attendance:** 5/5

**Purpose:** Mid-week progress check and blocker review.

**Discussion:**

- Job and application data structure agreed so frontend work can start in parallel.

- Discussed how filters should combine (keyword, location, job type, salary) in search results.

- Decided an applicant can apply only once per job and not after the deadline. Status values: Applied, Under Review, Interview, Offered, Rejected (plus Withdrawn).

- Agreed every story is closed only after a teammate reviews it against its acceptance criteria.

**Updates and assignments:**

| Member           | Update / assignment                                                                         |
|------------------|---------------------------------------------------------------------------------------------|
| Moussa Marc      | Job and application data in JSON storage; design of withdrawal and shortlist (US-14, US-15) |
| Wiame Essalahia  | Job search API with keyword, location, type and salary filters and the /jobs page (US-05)   |
| Harsh            | Application history dashboard layout (US-08)                                                |
| Chaymae Yartaoui | Job posting form and validation (US-04)                                                     |
| Yasmeen Shelkh   | Saved-jobs endpoints and Save button (US-09)                                                |

## Week 3 (Oct 19 – Oct 23): Sprint 2 build and review

### Meeting 6 — Monday, October 19, 2026

**Duration:** 50 minutes · **Attendance:** 5/5

**Purpose:** Review features in progress and confirm owners for the team-generated stories.

**Discussion:**

- Demoed job search with filters; feedback on empty-result messages and sorting by newest.

- Job posting form works; agreed employers should also be able to edit and close postings.

- Agreed the application history dashboard (US-08) shows status, date applied and job title.

- Confirmed each member owns at least one team-generated story.

**Updates and assignments:**

| Member           | Update / assignment                                         |
|------------------|-------------------------------------------------------------|
| Moussa Marc      | US-14 and US-15 backend; CI workflow                        |
| Wiame Essalahia  | US-05 ready for review; started US-06 apply flow            |
| Harsh            | US-08 dashboard (status, date applied, job title)           |
| Chaymae Yartaoui | US-04 create, edit and close postings                       |
| Yasmeen Shelkh   | US-09 deadline reminders; started US-12 follow-up reminders |

### Meeting 7 — Wednesday, October 21, 2026

**Duration:** 45 minutes · **Attendance:** 5/5

**Purpose:** Progress check and integration of features.

**Discussion:**

- US-05 job search and filtering merged (PR #45) after review.

- Tested that applying to a job appears on the history dashboard and in the employer’s applicant list.

- Discussed reminder logic for saved-job deadlines and unanswered applications (US-09, US-12).

- Agreed to group the shortlist (US-14) and withdraw-an-application (US-15) work into one pull request since they touch the same data.

**Updates and assignments:**

| Member           | Update / assignment                                                                        |
|------------------|--------------------------------------------------------------------------------------------|
| Moussa Marc      | US-14 and US-15 combined on one branch (feature/withdraw-integration)                      |
| Wiame Essalahia  | US-05 merged (PR #45); US-06 apply with the profile resume, duplicate and deadline checks |
| Harsh            | US-08 dashboard ready for a pull request                                                   |
| Chaymae Yartaoui | US-04 ready for a pull request; starting US-07                                             |
| Yasmeen Shelkh   | Saved jobs and deadline reminders working locally; follow-up reminders in progress         |

### Meeting 8 — Friday, October 23, 2026

**Duration:** 55 minutes · **Attendance:** 5/5

**Purpose:** End-of-week review and plan for closing Sprint 2.

**Discussion:**

- US-04 job posting management (PR #46) and US-08 application history dashboard (PR #47) merged on Oct 22.

- Reviewed remaining open stories: US-06, US-07, US-09, US-11, US-12, US-13, US-14, US-15.

- Agreed to finish and review all of them over the weekend and Monday so Sprint 2 can be closed.

- Discussed what goes into the Sprint 2 document, AI logs, contribution logs and these meeting minutes.

**Updates and assignments:**

| Member           | Update / assignment                                                                                               |
|------------------|-------------------------------------------------------------------------------------------------------------------|
| Moussa Marc      | Finish US-14 and US-15 (PR #55); CI tests and frontend build (PR #56); Sprint 2 document and README update      |
| Wiame Essalahia  | Finish US-06 (PR #49) and US-11 (PR #50); review and close remaining stories; Sprint 2 contribution log         |
| Harsh            | US-13 resume management; extra stories #51–#54 (job details, apply confirmation, manage resume, status tracking) |
| Chaymae Yartaoui | Finish US-07 review applicants and status updates (PR #48)                                                       |
| Yasmeen Shelkh   | Finish US-09 (PR #57) and US-12 (PR #58); final test pass of the recruiter flow; write meeting minutes          |

**Outcome after the meeting:** US-04 and US-07 were closed on Oct 25; US-06, US-09, US-11, US-12, US-14 and US-15 on Oct 26; US-13 on Oct 27. Harsh’s stories #51–#54 were closed Oct 27–29. Yasmeen fixed the missing recruiter navigation links (PR #61, Oct 28) and Marc closed the acceptance-test check for every Sprint 1 and 2 story (#59, Oct 29).

## Week 4 (Oct 26 – Oct 30): Sprint 2 retrospective and Sprint 3 scope

### Meeting 9 — Thursday, October 29, 2026

**Duration:** 60 minutes · **Attendance:** 5/5

**Purpose:** Sprint 2 retrospective and Sprint 3 scope.

**Discussion:**

- All Sprint 2 stories were closed; CI (PR #56) now runs the backend and frontend tests and builds the frontend on every pull request.

- What went well: one branch and one reviewed pull request per story; acceptance tests written for every Sprint 1 and 2 story (#59).

- What to improve: several pull requests were merged on the last two days of the sprint; the recruiter profile was missing links to the postings pages until Yasmeen found it during testing (PR #61).

- Agreed Sprint 3 themes: recruiter tools for postings and applicants, statistics on the job seeker dashboard, better notifications, part 1 of the AI feature (resume feedback) and access control hardening.

**Updates and assignments:**

| Member           | Update / assignment                                                                                |
|------------------|----------------------------------------------------------------------------------------------------|
| Moussa Marc      | Sprint 2 AI log (PR #62); propose dashboard chart and recruiter notification stories              |
| Wiame Essalahia  | Led the retrospective; propose candidate detail and statistics stories                             |
| Harsh            | Draft the Sprint 3 user stories with acceptance tests                                              |
| Chaymae Yartaoui | Research AI providers for resume feedback; propose access control story                            |
| Yasmeen Shelkh   | Propose recruiter posting management stories (archive, counts, date filter); write meeting minutes |
