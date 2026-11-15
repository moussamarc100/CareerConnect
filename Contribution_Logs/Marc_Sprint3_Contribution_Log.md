# Marc Moussa - Sprint 3 contribution log

## November 12, 2026 - Issue #68 / US-25

- Added an applications-per-week chart to My Applications.
- Added a selector for the current week plus the previous 3 or 11 weeks.
- Counted withdrawn applications and kept zero-application weeks visible.
- Used Monday-to-Sunday UTC weeks for consistent counts.
- Added six unit tests and included frontend tests in GitHub Actions.
- Validation: six frontend tests and seven existing backend tests passed; frontend production build passed.
- Browser acceptance checks are still pending. Instructions: `pages/tests/US25-manual-checks.md`.
- AI assisted with implementation, explanations and testing. Marc should review the code and complete the browser checks before merging.
- Time spent by Marc: to be filled in by Marc.

Issue: https://github.com/moussamarc100/CareerConnect/issues/68
Branch: feature/68-applications-over-time

## November 15, 2026 - Issues #69 / US-26 and #70 / US-27

- Added unread notifications for the recruiter who owns a posting when a seeker applies.
- Added the bell to recruiter posting pages and the recruiter profile. Clicking a new-application notification opens its applicants page.
- Added an owner-only endpoint to mark one notification as read. Opening the bell no longer marks everything read.
- Added error handling, repeat-click protection and protection against an older refresh overwriting the latest unread state.
- Added six backend tests, three frontend helper tests and five simulated UI interaction tests (including additional coverage for #68).
- Updated the previous status test to identify the seeker's notification by recipient/type, since the recruiter now also receives a notification.
- Validation: all 35 backend tests and all 15 reported frontend tests passed; production build and whitespace checks passed. UI clicks were tested in jsdom; a live-browser visual check was not performed.
- CI already runs both npm test commands. New tests are discovered automatically; jsdom is a development-only dependency.
- AI assisted with implementation, tests and documentation. Marc's review, personal reflection and actual time spent remain for Marc to fill in.

Issues: https://github.com/moussamarc100/CareerConnect/issues/69 and https://github.com/moussamarc100/CareerConnect/issues/70
Branch: feature/sprint3-notifications
