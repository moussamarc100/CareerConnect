# Sprint Three - AI Usage Log

Marc Moussa

## 1. Applications over time - issue #68

Purpose: Add a weekly applications chart to the dashboard.

Prompt: "check the new updates and the new issues i need to do. do the first one and push it"

AI response summary: AI checked the new assigned issues and selected #68 as the earliest one. It implemented the grouping helper, chart, range selector, tests and CI test step. It explained that withdrawn applications still count as submissions and used Monday-to-Sunday UTC weeks.

Validation: AI ran six new unit tests, seven existing backend tests and the frontend build successfully. Browser acceptance checks are pending. The tests use fixed dates and fake applications, without changing local account data.

Decision: Implementation prepared for review; Marc's review and final decision are pending.

Reflection: To be completed by Marc after reviewing and testing the feature.

Responsible person: Marc Moussa.

Evidence: Keep this conversation's original prompt and generated output with the final Sprint 3 PDF report. This Markdown file is a working log, not the required final PDF.

## 2. Recruiter notifications and marking one notification read

Purpose: Complete issues #69 and #70, with simple comments and automated tests.

Prompt: "ok now we need to finish everythinng for sprint three. finish my issues. and their tests and push everything when done. dont forget to make sure the code is commented and understandable"

AI response summary: AI implemented a notification for the posting owner after a successful application, a clickable recruiter bell, and an owner-only endpoint for marking one notification read. It changed the bell so opening it does not clear all unread notifications. It added backend and frontend tests, including simulated clicks and navigation.

Modifications during validation: An older status test expected the first notification to belong to the seeker. AI changed it to find the notification by recipient and type. AI also added simulated interaction tests for the weekly chart from #68.

Validation: All 35 backend tests and 15 reported frontend tests passed, along with the frontend build. Tests cover ownership, repeat clicks, storage failures, unread counts and recruiter navigation. UI interaction tests use jsdom and fake requests. No live-browser visual check was performed. Existing CI runs these tests automatically; a remote run has not been verified here.

Decision: Code prepared for team review. Marc's final review and personal reflection are still to be completed.

Responsible person: Marc Moussa.
