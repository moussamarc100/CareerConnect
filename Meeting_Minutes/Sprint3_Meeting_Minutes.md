# CareerConnect Meeting Minutes – Sprint 3

Repository: https://github.com/moussamarc100/CareerConnect

Issue and pull request numbers refer to the repository above.

## Week 5 (Nov 2 – Nov 6): Sprint 3 planning

### Meeting 10 — Monday, November 2, 2026

**Duration:** 50 minutes · **Attendance:** 5/5

**Purpose:** Review the draft Sprint 3 stories.

**Discussion:**

- Walked through Harsh’s draft stories US-20 to US-31.

- Agreed the AI feature starts with resume feedback (US-30) and that job matching moves to Sprint 4.

- Agreed the AI API key stays in server/.env, is never committed, and that tests mock the AI client so CI never calls the real API.

- Agreed each acceptance test (AT-xx.x) gets one automated test.

**Updates and assignments:**

| Member           | Update / assignment                                                                          |
|------------------|----------------------------------------------------------------------------------------------|
| Moussa Marc      | Review US-25 to US-27 acceptance tests                                                       |
| Wiame Essalahia  | Review US-23 and US-24 acceptance tests                                                      |
| Harsh            | Finish the story file with acceptance tests (Sprint3_GitHub_Issues.md) and create the issues |
| Chaymae Yartaoui | Review US-30 and US-31; choose the Gemini API for resume feedback                            |
| Yasmeen Shelkh   | Review US-20 to US-22 acceptance tests; write meeting minutes                                |

### Meeting 11 — Thursday, November 5, 2026

**Duration:** 45 minutes · **Attendance:** 5/5

**Purpose:** Finalize the Sprint 3 backlog and assign owners.

**Discussion:**

- Harsh created the Sprint 3 issues #63–#74 and added Sprint3_GitHub_Issues.md to the repository.

- Each member took two or three stories.

- Agreed archived postings must not appear in job search, and withdrawn applications are not counted in statistics or application counts.

**Updates and assignments:**

| Member           | Update / assignment                                                                                                                       |
|------------------|-------------------------------------------------------------------------------------------------------------------------------------------|
| Moussa Marc      | US-25 applications over time (#68); US-26 recruiter notified of new applications (#69); US-27 mark individual notifications as read (#70) |
| Wiame Essalahia  | US-23 review a candidate’s full application (#66); US-24 application statistics on the dashboard (#67)                                    |
| Harsh            | US-28 dedicated interview notification (#71); US-29 delete notifications (#72)                                                            |
| Chaymae Yartaoui | US-30 AI resume feedback, part 1 (#73); US-31 access control hardening (#74)                                                              |
| Yasmeen Shelkh   | US-20 archive and reopen postings (#63); US-21 application counts (#64); US-22 filter applicants by date (#65); write meeting minutes     |

## Week 6 (Nov 9 – Nov 13): Sprint 3 build

### Meeting 12 — Monday, November 9, 2026

**Duration:** 45 minutes · **Attendance:** 5/5

**Purpose:** Progress check and blocker review.

**Discussion:**

- Marc and Harsh both change the notification code (US-26, US-27, US-28, US-29); agreed Marc merges first and Harsh builds on top.

- Chaymae’s shared test helper (users, jobs, applications, notifications and an isolated test server) will be reused by everyone’s tests.

- US-23 needs the cover note in the applicants response; Wiame adds it with a shared buildApplicant function.

**Updates and assignments:**

| Member           | Update / assignment                                                                  |
|------------------|--------------------------------------------------------------------------------------|
| Moussa Marc      | Weekly applications chart with a 4 or 12 week selector (US-25)                       |
| Wiame Essalahia  | Candidate detail page and route (US-23); computeStats helper (US-24)                 |
| Harsh            | Interview notification design (US-28)                                                |
| Chaymae Yartaoui | Test helper and access control tests (US-31)                                         |
| Yasmeen Shelkh   | Archive and reopen endpoints and Active/Archived tabs (US-20); write meeting minutes |

### Meeting 13 — Thursday, November 12, 2026

**Duration:** 50 minutes · **Attendance:** 5/5

**Purpose:** Review the first Sprint 3 pull requests.

**Discussion:**

- Merged today: applications chart (PR #75), access control tests (PR #76) and candidate detail view (PR #77).

- US-24 statistics opened for review (PR #78).

- Chaymae checked that the access control tests fail when a security rule is removed.

- Chaymae’s first calls to the Gemini API failed because of the model name and timeout; she is fixing this before opening the pull request.

**Updates and assignments:**

| Member           | Update / assignment                                                                   |
|------------------|---------------------------------------------------------------------------------------|
| Moussa Marc      | Recruiter notifications and mark-one-as-read (US-26, US-27)                           |
| Wiame Essalahia  | US-23 merged (PR #77); US-24 in review (PR #78)                                     |
| Harsh            | US-28 and US-29 after Marc’s notification changes                                     |
| Chaymae Yartaoui | US-31 merged (PR #76); US-30 text extraction from PDF and DOCX and the Gemini client |
| Yasmeen Shelkh   | US-21 application counts and US-22 date filter; write meeting minutes                 |

## Week 7 (Nov 16 – Nov 20): Sprint 3 review

### Meeting 14 — Monday, November 16, 2026

**Duration:** 50 minutes · **Attendance:** 5/5

**Purpose:** Integration and remaining Sprint 3 stories.

**Discussion:**

- Merged since last meeting: US-24 statistics (PR #78), recruiter notifications and individual read actions (PR #79), AI resume feedback (PR #80).

- Demoed the "Get AI feedback" button with loading, error and retry states and the "AI-generated" label.

- Yasmeen opened US-20, US-21 and US-22 (PRs #86–#88) with one test per acceptance test; Harsh to check them against the acceptance tests and merge.

- Agreed everyone adds their Sprint 3 contribution log, AI log and test coverage document by Nov 19.

**Updates and assignments:**

| Member           | Update / assignment                                                                       |
|------------------|-------------------------------------------------------------------------------------------|
| Moussa Marc      | Sprint 3 AI log                                                                           |
| Wiame Essalahia  | Sprint 3 contribution log and AI log; Sprint 3 summary report                             |
| Harsh            | Check and merge PRs #86–#88; finish US-28 and US-29; CI test coverage document          |
| Chaymae Yartaoui | Sprint 3 contribution log and test coverage document (PRs #81, #82)                     |
| Yasmeen Shelkh   | PRs #86–#88 (merged Nov 17); Sprint 3 contribution log; write meeting minutes |

### Meeting 15 — Wednesday, November 18, 2026

**Duration:** 55 minutes · **Attendance:** 5/5

**Purpose:** Sprint 3 review and wrap-up.

**Discussion:**

- All 12 Sprint 3 stories (#63–#74) closed between Nov 12 and Nov 17.

- Demoed archive/reopen, application counts, date filter, candidate detail, statistics, applications chart, recruiter notifications, interview notifications, deleting notifications and AI resume feedback.

- Harsh showed interview scheduling and multiple named resumes, which he is finishing before the submission.

- Reviewed contribution logs, AI logs and test coverage documents before submission.

**Updates and assignments:**

| Member           | Update / assignment                                                                 |
|------------------|-------------------------------------------------------------------------------------|
| Moussa Marc      | Merge Sprint 3 AI log (PR #89)                                                     |
| Wiame Essalahia  | Check that every closed story was reviewed against its acceptance tests             |
| Harsh            | Finish interview scheduling and named resumes; Sprint 3 contribution log and AI log |
| Chaymae Yartaoui | Collect AI feature evidence for the report                                          |
| Yasmeen Shelkh   | Final test pass in the browser for the recruiter pages; write meeting minutes       |

**Outcome after the meeting:** Marc merged the Sprint 3 AI log (PR #89) and Harsh pushed interview scheduling and multiple named resumes on Nov 19.
