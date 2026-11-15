# Marc's Sprint 3 test coverage

Run `npm ci --prefix server`, `npm ci --prefix pages`, then:

- `npm test --prefix server`: real Express endpoints with fake JSON storage.
- `npm test --prefix pages`: date grouping, notification request helpers, and simulated UI clicks using jsdom.
- `npm run build --prefix pages`: production compilation.

These commands run in the existing GitHub Actions pipeline on pushes and pull requests. No production accounts, resumes or AI services are used by these tests.

| Issue / acceptance criteria | Automated evidence |
| --- | --- |
| #68 AT-25.1 / AT-25.3: weekly counts, withdrawn submissions and zero weeks | `pages/tests/groupByWeek.test.js`, `pages/tests/dashboardInteractions.test.js` |
| #68 AT-25.2 / AT-25.4: 4/12-week selector and empty message | `pages/tests/dashboardInteractions.test.js` |
| #69 AT-26.1 / AT-26.2: unread notification with applicant/job, only to owner | `server/tests/notifications.test.js` |
| #69 AT-26.3: clicking opens correct applicants page | `pages/tests/dashboardInteractions.test.js`, `pages/tests/notificationActions.test.js` |
| #69 AT-26.4: notification failure does not cancel application | `server/tests/notifications.test.js` |
| #70 AT-27.1: one click changes 3 unread to 2 and changes styling | backend notification tests and dashboard interaction tests |
| #70 AT-27.2 / AT-27.4: other user's or missing id returns 404 | `server/tests/notifications.test.js` |
| #70 AT-27.3: repeating a read succeeds without decreasing count again | backend notification tests and dashboard interaction tests |

Additional checks cover unauthenticated access, rejected/duplicate applications, repeat notification creation, failed writes and failed client requests.

## Demo steps

1. Use a recruiter account with an open posting and a separate seeker account with a resume.
2. Apply as the seeker. Open the recruiter's bell: it should show an unread message with the seeker name and posting title. A second recruiter should not receive it.
3. Click the message. It should open the matching applicants page and mark only that message read.
4. With several unread messages, open and close the bell without clicking one. The unread count should stay unchanged.
5. Check the seeker's My Applications chart and switch between 4 and 12 weeks.

Automated tests passed on November 15, 2026. A live-browser visual check and the team's final review remain separate from these simulated UI tests.
