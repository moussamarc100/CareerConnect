# Issue #68: applications over time

Automated checks: run `npm test` in `pages/`. The grouping tests cover counts, 4/12-week ranges, zero weeks, withdrawn applications, UTC week/year boundaries and invalid dates. GitHub Actions runs these tests on pushes and pull requests.

## Browser acceptance checks (not yet run)

Use a test job-seeker account. Start the backend and frontend, log in, then open `/applications`.

- [ ] AT-25.1: With test applications in three different weeks, check the chart's counts against their appliedAt dates. A withdrawn application must still count. Changing the status filter must not change the chart.
- [ ] AT-25.2: Select Last 12 weeks and check there are 12 weekly columns. Switch back to Last 4 weeks and check there are 4.
- [ ] AT-25.3: Check that a week without submissions shows 0. Dates are UTC, weeks start Monday, and the current week is included.
- [ ] AT-25.4: Log in with an account that has no applications and check the friendly empty message. An account with only older applications should instead show zero counts for the selected period.
- [ ] Check keyboard access to the selector and that the chart scrolls horizontally on a narrow screen.

The component uses the full list returned by the existing authenticated `/api/applications/me` route. It does not read other users' applications or change stored data.
