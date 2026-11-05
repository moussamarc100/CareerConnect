# CareerConnect Sprint 3: GitHub Issues (copy-paste ready)

How to use: for each story below, create a new GitHub issue. Copy the **Title** line into the title field and everything under **Body** into the description. Add labels `sprint-3`, `user-story`, and the feature label. The `- [ ]` items become clickable checkboxes on GitHub.

Existing stories use US-01 to US-19, so Sprint 3 continues from US-20.

---

## Issue 1

**Title:** US-20: Archive and reopen my job postings

**Labels:** `sprint-3` `user-story` `recruiter-dashboard` `priority: high`

**Body:**

```
### User story
As a recruiter, I want to archive and reopen my job postings so that closed positions leave job search but stay in my records and can be reused.

### Context
Postings can already be created, edited and closed (PATCH /api/jobs/:id/close). Closed postings cannot be reopened and there is no archived view.

### Acceptance criteria
- A recruiter can archive an open or closed posting from the postings list.
- An archived posting no longer appears in job search for job seekers.
- Archived postings and their applications remain visible to the recruiter in an "Archived" tab.
- A recruiter can reopen an archived posting and it appears in job search again.
- A recruiter cannot archive or reopen another recruiter's posting (403).

### Acceptance tests
- [ ] AT-20.1: Given an open posting, when I click Archive and confirm, then its status becomes "archived" and it no longer appears in GET /api/jobs results.
- [ ] AT-20.2: Given an archived posting with 3 applications, when I open the Archived tab, then I still see the posting and all 3 applications.
- [ ] AT-20.3: Given an archived posting, when I click Reopen, then its status becomes "open" and it appears in job search.
- [ ] AT-20.4: Given a posting owned by another recruiter, when I call the archive endpoint, then I receive 403 and the posting is unchanged.

### Tasks
- [ ] Add PATCH /api/jobs/:id/archive and /api/jobs/:id/reopen
- [ ] Exclude archived postings from GET /api/jobs
- [ ] Add Archive / Reopen buttons and an Archived tab to RecruiterJobsList
- [ ] Write unit tests (server/tests)
- [ ] Update the contribution log and AI usage log

### Estimate / Priority
5 points / High
```

---

## Issue 2

**Title:** US-21: See the number of applications on each of my postings

**Labels:** `sprint-3` `user-story` `recruiter-dashboard` `priority: high`

**Body:**

```
### User story
As a recruiter, I want to see how many applications each posting has received, broken down by status, so that I know where to focus my attention from one place.

### Context
The postings list shows title, company, location and deadline but no application counts. Counts are only visible after opening each posting's applicants page.

### Acceptance criteria
- Each posting card shows the total number of applications received.
- Each card also shows how many are still "Applied" (not yet reviewed).
- Withdrawn applications are not counted.
- Counts update after a status change or a new application.

### Acceptance tests
- [ ] AT-21.1: Given a posting with 4 applications (1 withdrawn), when I open my postings list, then the card shows 3 total applications.
- [ ] AT-21.2: Given a posting with 2 "Applied" and 1 "Interview" application, when I view the list, then the card shows 2 awaiting review.
- [ ] AT-21.3: Given a posting with no applications, when I view the list, then the card shows 0 and no error.
- [ ] AT-21.4: Given I change an application from "Applied" to "Under Review", when I reload the list, then the awaiting-review count drops by 1.

### Tasks
- [ ] Extend GET /api/jobs/mine to include applicationCount and appliedCount
- [ ] Display counts on RecruiterJobsList cards
- [ ] Write unit tests
- [ ] Update the contribution log and AI usage log

### Estimate / Priority
3 points / High
```

---

## Issue 3

**Title:** US-22: Filter applicants by date applied

**Labels:** `sprint-3` `user-story` `recruiter-dashboard` `priority: medium`

**Body:**

```
### User story
As a recruiter, I want to filter a posting's applicants by the date they applied (in addition to status) so that I can review recent applications first.

### Context
The applicants page already filters by status and shortlist. There is no date filter and no sort option.

### Acceptance criteria
- A recruiter can choose a date range (from / to) on the applicants page.
- The date filter combines with the existing status and shortlist filters.
- A recruiter can sort by newest or oldest.
- An empty result shows "No applicants match these filters".

### Acceptance tests
- [ ] AT-22.1: Given applicants who applied on different days, when I set a from/to range, then only applicants inside that range are shown.
- [ ] AT-22.2: Given status filter "Interview" and a date range, when both are active, then only applicants matching both are shown.
- [ ] AT-22.3: Given a range that matches nobody, when I apply it, then the empty-state message is shown.
- [ ] AT-22.4: Given the sort is set to "Oldest first", when the list loads, then the earliest application is at the top.

### Tasks
- [ ] Add date range inputs and sort dropdown to JobApplicants.jsx
- [ ] Extract the filter logic into a testable helper
- [ ] Write unit tests for the helper
- [ ] Update the contribution log and AI usage log

### Estimate / Priority
3 points / Medium
```

---

## Issue 4

**Title:** US-23: Review a candidate's full application before deciding

**Labels:** `sprint-3` `user-story` `recruiter-dashboard` `priority: high`

**Body:**

```
### User story
As a recruiter, I want to open a candidate's full application (profile, resume, cover note, status history) in one view and update their status so that I can make hiring decisions without switching pages.

### Context
Status updates (PATCH /api/applications/:id/status), resume download, shortlist and recruiter notes already exist. The cover note submitted by the applicant is stored but not shown to the recruiter.

### Acceptance criteria
- A recruiter can open a candidate detail view from the applicants list.
- The view shows name, email, headline, cover note, resume link, status history, shortlist state and recruiter notes.
- The recruiter can change the status from this view and the change is saved.
- A recruiter can only open candidates for their own postings.

### Acceptance tests
- [ ] AT-23.1: Given an application with a cover note, when I open the candidate view, then the cover note and resume link are displayed.
- [ ] AT-23.2: Given a candidate with status "Applied", when I set "Under Review" in the detail view, then the status is saved and a new entry appears in the history.
- [ ] AT-23.3: Given an application for another recruiter's posting, when I request it, then I receive 403.
- [ ] AT-23.4: Given a withdrawn application, when I try to change its status, then I receive 409 and the status is unchanged.

### Tasks
- [ ] Include coverNote in the applicants API response
- [ ] Build the candidate detail panel/page
- [ ] Reuse StatusDropdown, shortlist and notes components
- [ ] Write unit tests
- [ ] Update the contribution log and AI usage log

### Estimate / Priority
5 points / High
```

---

## Issue 5

**Title:** US-24: See my application statistics on the dashboard

**Labels:** `sprint-3` `user-story` `analytics` `priority: high`

**Body:**

```
### User story
As a job seeker, I want to see summary statistics of my job search (total applications, interviews, offers, response rate) so that I understand how my search is going.

### Context
My Applications already lists applications and shows a count per status with a status filter. There are no aggregate metrics.

### Acceptance criteria
- The dashboard shows total applications, number of interviews, number of offers, and number of rejections.
- The dashboard shows a response rate: applications that moved past "Applied" divided by total (withdrawn excluded).
- With no applications, the stats show 0 and a prompt to start applying.
- Stats are computed per logged-in user only.

### Acceptance tests
- [ ] AT-24.1: Given 10 applications (4 Applied, 3 Under Review, 2 Interview, 1 Rejected), when I open the dashboard, then total = 10, interviews = 2, rejections = 1.
- [ ] AT-24.2: Given the same data, when the stats load, then the response rate shows 60%.
- [ ] AT-24.3: Given I have no applications, when I open the dashboard, then I see 0 values and a "Start applying" link to /jobs.
- [ ] AT-24.4: Given another user's applications exist, when I open my dashboard, then they are not included in my numbers.

### Tasks
- [ ] Add GET /api/applications/me/stats (or compute in a tested helper)
- [ ] Add a stats card row to ApplicationsDashboard.tsx
- [ ] Write unit tests for the calculation
- [ ] Update the contribution log and AI usage log

### Estimate / Priority
3 points / High
```

---

## Issue 6

**Title:** US-25: See my applications submitted over time

**Labels:** `sprint-3` `user-story` `analytics` `priority: medium`

**Body:**

```
### User story
As a job seeker, I want a chart of how many applications I submitted per week so that I can track and improve my job-search activity.

### Context
Each application stores appliedAt. No chart or time grouping exists yet. The frontend has no chart library, so a simple CSS/SVG bar chart is acceptable.

### Acceptance criteria
- The dashboard shows a bar chart of applications per week.
- The user can switch between the last 4 weeks and the last 12 weeks.
- Weeks with no applications are shown with a value of 0.
- Withdrawn applications still count as submitted.

### Acceptance tests
- [ ] AT-25.1: Given applications submitted in three different weeks, when I open the dashboard, then the chart shows the correct count for each week.
- [ ] AT-25.2: Given the chart is on "Last 4 weeks", when I switch to "Last 12 weeks", then the chart shows 12 bars.
- [ ] AT-25.3: Given a week with no applications, when the chart renders, then that week appears with value 0.
- [ ] AT-25.4: Given I have no applications, when I open the dashboard, then an empty-state message is shown instead of a broken chart.

### Tasks
- [ ] Write a groupByWeek helper (pure function)
- [ ] Build the bar chart component with a range toggle
- [ ] Write unit tests for the helper (including empty weeks and week boundaries)
- [ ] Update the contribution log and AI usage log

### Estimate / Priority
5 points / Medium
```

---

## Issue 7

**Title:** US-26: Recruiters get notified of new applications

**Labels:** `sprint-3` `user-story` `notifications` `priority: high`

**Body:**

```
### User story
As a recruiter, I want an in-app notification when someone applies to one of my postings so that I can review candidates quickly.

### Context
Job seekers already get status and reminder notifications. POST /api/applications does not create any notification for the recruiter, and the bell is only shown to job seekers.

### Acceptance criteria
- When a job seeker applies, the posting's recruiter receives a notification with the applicant name and job title.
- Only the recruiter who owns the posting is notified.
- The notification appears in the recruiter's notification bell with an unread count.
- Clicking it opens that posting's applicants page.
- A failure to create the notification must not cancel the application.

### Acceptance tests
- [ ] AT-26.1: Given an open posting, when a job seeker submits an application, then the owner recruiter has a new unread notification naming the applicant and the job.
- [ ] AT-26.2: Given two recruiters, when a seeker applies to recruiter A's posting, then recruiter B receives nothing.
- [ ] AT-26.3: Given a new-application notification, when the recruiter clicks it, then they land on /recruiter/jobs/:id/applicants.
- [ ] AT-26.4: Given notification creation throws an error, when a seeker applies, then the application is still saved (201).

### Tasks
- [ ] Add notifyNewApplication in server/utils/notifications.js and call it from POST /api/applications
- [ ] Show NotificationBell in RecruiterLayout
- [ ] Add link/navigation to notifications
- [ ] Write unit tests
- [ ] Update the contribution log and AI usage log

### Estimate / Priority
3 points / High
```

---

## Issue 8

**Title:** US-27: Mark individual notifications as read

**Labels:** `sprint-3` `user-story` `notifications` `priority: medium`

**Body:**

```
### User story
As a user, I want to mark a single notification as read so that I can keep track of which updates I still need to act on.

### Context
Only PATCH /api/notifications/read-all exists. There is no way to mark one notification as read.

### Acceptance criteria
- Clicking a notification marks it as read and lowers the unread count by 1.
- Read notifications look different from unread ones.
- A user cannot mark another user's notification as read (404/403).
- Marking an already-read notification does not cause an error.

### Acceptance tests
- [ ] AT-27.1: Given 3 unread notifications, when I click one, then it is marked read and the badge shows 2.
- [ ] AT-27.2: Given a notification that belongs to another user, when I call PATCH /api/notifications/:id/read, then I receive 404 and it stays unread.
- [ ] AT-27.3: Given an already-read notification, when I mark it read again, then the response is successful and nothing changes.
- [ ] AT-27.4: Given a notification id that does not exist, when I mark it read, then I receive 404.

### Tasks
- [ ] Add PATCH /api/notifications/:id/read (owner only)
- [ ] Update NotificationBell to mark on click
- [ ] Write unit tests
- [ ] Update the contribution log and AI usage log

### Estimate / Priority
2 points / Medium
```

---

## Issue 9

**Title:** US-28: Get a dedicated notification for interview invitations

**Labels:** `sprint-3` `user-story` `notifications` `priority: high`

**Body:**

```
### User story
As a job seeker, I want a clear, highlighted notification when a recruiter moves my application to "Interview" so that I do not miss an interview invitation.

### Context
A generic status notification ("Your application ... is now: Interview.") is already created on every status change. Interview invitations are not distinguished from other updates.

### Acceptance criteria
- Moving an application to "Interview" creates a notification of type "interview" with a clear invitation message.
- Interview notifications are visually highlighted in the bell.
- Other status changes keep creating the normal "status" notification.
- Only one notification is created per status change (no duplicate generic + interview notification).

### Acceptance tests
- [ ] AT-28.1: Given an "Applied" application, when the recruiter sets "Interview", then the seeker receives a notification of type "interview" mentioning the job and company.
- [ ] AT-28.2: Given an "Applied" application, when the recruiter sets "Rejected", then the seeker receives a normal "status" notification.
- [ ] AT-28.3: Given the recruiter sets "Interview", when I list my notifications, then exactly one notification exists for that change.
- [ ] AT-28.4: Given an interview notification, when I open the bell, then it is displayed with a highlighted style.

### Tasks
- [ ] Update notifyStatusChange to create an "interview" type for the Interview status
- [ ] Style interview notifications in NotificationBell.css
- [ ] Write unit tests in server/tests
- [ ] Update the contribution log and AI usage log

### Estimate / Priority
3 points / High
```

---

## Issue 10

**Title:** US-29: Delete notifications I no longer need

**Labels:** `sprint-3` `user-story` `notifications` `priority: low`

**Body:**

```
### User story
As a user, I want to delete a notification, or clear all read notifications, so that my notification list stays tidy.

### Acceptance criteria
- Each notification has a delete action.
- A "Clear read" action removes all of the user's read notifications.
- Deleting a notification never removes another user's notification.
- A deleted deadline or follow-up reminder is not re-created on the next check.

### Acceptance tests
- [ ] AT-29.1: Given a notification, when I delete it, then it no longer appears in my list.
- [ ] AT-29.2: Given 2 read and 1 unread notification, when I click "Clear read", then only the unread one remains.
- [ ] AT-29.3: Given a notification that belongs to another user, when I call DELETE on it, then I receive 404 and it still exists.
- [ ] AT-29.4: Given I deleted a deadline reminder, when notifications are checked again, then the same reminder is not created again.

### Tasks
- [ ] Add DELETE /api/notifications/:id and DELETE /api/notifications/read
- [ ] Keep the dedupe key so deleted reminders are not regenerated (e.g. soft delete with a dismissed flag)
- [ ] Add delete buttons to NotificationBell
- [ ] Write unit tests
- [ ] Update the contribution log and AI usage log

### Estimate / Priority
3 points / Low
```

---

## Issue 11

**Title:** US-30: Upload my resume and get AI-generated feedback (AI feature, part 1)

**Labels:** `sprint-3` `user-story` `ai-feature` `priority: high`

**Body:**

```
### User story
As a job seeker, I want AI-generated feedback on my uploaded resume so that I can improve it before applying.

### Sprint scope
Sprint 3 (start): backend endpoint, AI API call, basic feedback display on the profile page.
Sprint 4 (finish): feedback history, job-targeted feedback, polish.

### Context
Resume upload and storage already exist (POST/GET/DELETE /api/profile/resume).

### Acceptance criteria
- A "Get AI feedback" button is shown on the profile page when a resume is uploaded.
- The server reads the saved resume text and sends it to the AI API (API key stored in an environment variable, never committed).
- The response shows concrete suggestions grouped by category (content, formatting, keywords).
- The result is labelled "AI-generated".
- If there is no resume, the AI service fails or times out, the user sees a clear error and can retry.
- All prompts, outputs, edits and validation steps are recorded in the AI Usage Log.

### Acceptance tests
- [ ] AT-30.1: Given I uploaded a valid resume, when I click "Get AI feedback", then I see at least one suggestion and the AI-generated label.
- [ ] AT-30.2: Given I have no resume, when I request feedback, then I receive 400 with a message asking me to upload one, and no AI call is made.
- [ ] AT-30.3: Given the AI service returns an error (mocked), when I request feedback, then I see a friendly error message and can retry without the app crashing.
- [ ] AT-30.4: Given I am not logged in, when I call the feedback endpoint, then I receive 401.

### Tasks
- [ ] Add POST /api/profile/resume/feedback
- [ ] Extract resume text (document the supported formats)
- [ ] Design and version the prompt
- [ ] Build feedback UI with loading and error states
- [ ] Unit tests with the AI client mocked (CI must not call the real API)
- [ ] Log prompts and outputs in the AI Usage Log
- [ ] Update the contribution log

### Estimate / Priority
8 points / High
```

---

## Issue 12

**Title:** US-31: Recruiters only see and manage what belongs to them (access control hardening)

**Labels:** `sprint-3` `user-story` `recruiter-dashboard` `quality` `priority: medium`

**Body:**

```
### User story
As a recruiter, I want my dashboard, postings and applicant data to be private to me so that other users cannot view or change my hiring information.

### Context
Ownership checks exist on several routes (edit, close, applicants, status). Sprint 3 adds archive, reopen, counts and notifications, so access control must be verified across all of them with tests.

### Acceptance criteria
- Every recruiter endpoint rejects job seekers (403) and logged-out users (401).
- Every recruiter endpoint rejects recruiters who do not own the posting (403).
- Job seekers can only read their own applications and notifications.
- Tests for these rules run automatically in CI.

### Acceptance tests
- [ ] AT-31.1: Given I am logged in as a job seeker, when I call the archive, reopen, edit or applicants endpoints, then I receive 403.
- [ ] AT-31.2: Given I am not logged in, when I call any recruiter endpoint, then I receive 401.
- [ ] AT-31.3: Given I am recruiter A, when I call endpoints on recruiter B's posting, then I receive 403 and nothing changes.
- [ ] AT-31.4: Given I am a job seeker, when I request GET /api/applications/me, then I only see my own applications.

### Tasks
- [ ] Write a shared test helper for creating users, jobs and applications
- [ ] Add authorization tests for all Sprint 3 endpoints
- [ ] Confirm the tests run in the existing CI workflow (npm test in server/)
- [ ] Update the contribution log and AI usage log

### Estimate / Priority
3 points / Medium
```

---

## Coverage check against the Sprint 3 guidelines

| Guideline feature | Stories |
|---|---|
| Recruiter Dashboard and Posting Management | US-20, US-21, US-22, US-23, US-31 |
| Application Analytics and History Dashboard | US-24, US-25 |
| Notifications and Reminders | US-26, US-27, US-28, US-29 |
| AI feature (start in Sprint 3) | US-30 |

Every story has at least 3 acceptance tests, so the "at least one acceptance test per Sprint 3 user story" requirement is met.
