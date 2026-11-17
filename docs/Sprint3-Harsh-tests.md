# Harsh

# 's Sprint 3 test coverage

Run `npm ci --prefix server`, `npm ci --prefix pages`, then:

* `npm test --prefix server`: real Express endpoints with fake JSON storage.
* `npm test --prefix pages`: date grouping, notification request helpers, and simulated UI clicks using jsdom.
* `npm run build --prefix pages`: production compilation.

These commands run in the existing GitHub Actions pipeline on pushes and pull requests. No production accounts, resumes or AI services are used by these tests.

|Issue / acceptance criteria|Automated evidence|
|-|-|
|US-28 AT-28.1 / AT-28.3: Interview creates exactly one "interview" notification naming the job and company|`server/tests/interviewAndDelete.test.js`|
|US-28 AT-28.2: other statuses keep the normal "status" notification|`server/tests/interviewAndDelete.test.js`|
|US-28 AT-28.4: interview notification is highlighted in the bell|`pages/tests/dashboardInteractions.test.js`|
|US-29 AT-29.1: delete one notification, unread count updates|`server/tests/interviewAndDelete.test.js`, `pages/tests/dashboardInteractions.test.js`|
|US-29 AT-29.2: "Clear read" removes only read notifications|`server/tests/interviewAndDelete.test.js`, `pages/tests/dashboardInteractions.test.js`|
|US-29 AT-29.3: another user's notification returns 404 and is unchanged|`server/tests/interviewAndDelete.test.js`|
|US-29 AT-29.4: a deleted deadline reminder is not created again|`server/tests/interviewAndDelete.test.js`|

Additional checks cover unauthenticated access, repeated and missing-id deletes, failed delete requests, rejected/duplicate applications, repeat notification creation, failed writes and failed client requests.

### 

### Demo steps for US-28 and US-29

1. As a recruiter, move a seeker's application to "Interview". As that seeker, open the bell: a green "Interview invitation" item appears (only one notification for that change).
2. Move another application to "Under Review" or "Rejected": it shows as a normal status notification.
3. Click a notification so it is read, then click its x button: it disappears. Reload: it stays gone.
4. Read two notifications and keep one unread, then click "Clear read": only the unread one remains.
5. Save a job with a deadline within 3 days, delete its reminder and reload: the reminder is not created again.

