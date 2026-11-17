# Sprint Two - AI Usage Log

Harsh Shewraj (40320653)

> **How to finish this file:** every line marked `FILL IN` needs Harsh's real answer (the exact prompt he typed, what the AI gave back, what he changed). Entries are pre-filled only with what is already recorded in `Contribution_Logs/Harsh_Sprint2_Contribution_Log.md`. **Delete any entry where no AI was used**, and add an entry for any AI use that is missing. Remove this note before exporting to PDF.

## 1. View job details - US-01 (issue #51)

Purpose: Build the `/jobs/:id` details page, the "View details" button on job cards and the "Job not found" state.

AI tool: FILL IN (Claude / Gemini / other)

Prompt: FILL IN - paste the exact prompt, or a chat link.

AI response summary: FILL IN - what the AI proposed or generated (components, routes, fixes).

Modifications during validation: FILL IN - what Harsh changed or rejected, or "none".

Validation: Tested the page in the browser and wrote the acceptance tests for US-01 (listed in the contribution log). FILL IN - confirm, and add what was checked (valid id, invalid id, back navigation).

Decision: FILL IN - Accepted / Modified / Rejected.

Reflection: FILL IN - one or two sentences in Harsh's own words.

Responsible person: Harsh Shewraj.

Evidence: FILL IN - chat link or the full prompt and output kept for the PDF appendix.

## 2. Apply to a job and get confirmation - US-02 (issue #52)

Purpose: Add the "Applied" state on the Apply button and the application confirmation.

AI tool: FILL IN

Prompt: FILL IN

AI response summary: FILL IN

Modifications during validation: FILL IN

Validation: Acceptance tests for US-02 and manual testing (3.5 h in the contribution log). FILL IN - confirm and add specifics (double apply blocked, button state after reload).

Decision: FILL IN

Reflection: FILL IN

Responsible person: Harsh Shewraj.

Evidence: FILL IN

## 3. Manage my resume - US-03 (issue #53, PR #58)

Purpose: Resume card on the profile page (file type and 5 MB check, View / Replace / Delete, drag and drop, upload date), `GET` and `DELETE /api/profile/resume`, recruiter access to applicant resumes, the `resumeStorage.js` helper.

AI tool: FILL IN

Prompt: FILL IN

AI response summary: FILL IN

Modifications during validation: FILL IN

Validation: `server/tests/resume.test.js` and manual testing (commit 6b2054a). FILL IN - confirm the tests passed, and add the manual checks (wrong file type, file over 5 MB, replace, delete).

Decision: FILL IN

Reflection: FILL IN

Responsible person: Harsh Shewraj.

Evidence: FILL IN

## 4. Track application status - US-04 (issue #54)

Purpose: Add the "Under Review" status, badge colour and tooltip, status filter cards, the recruiter status dropdown and filter, and the backend `ALLOWED_STATUSES` check.

AI tool: FILL IN

Prompt: FILL IN

AI response summary: FILL IN

Modifications during validation: FILL IN

Validation: `server/tests/status.test.js` (checks that only the owning recruiter can change a status, invalid statuses are rejected, history is saved) and manual testing (commit c5f8072). FILL IN - confirm.

Decision: FILL IN

Reflection: FILL IN

Responsible person: Harsh Shewraj.

Evidence: FILL IN

## 5. Acceptance tests for US-01 to US-04 (issues #50-#54)

Purpose: Write at least two labelled acceptance tests per story and link them to the story and its tasks.

AI tool: FILL IN

Prompt: FILL IN

AI response summary: FILL IN

Modifications during validation: FILL IN

Validation: Compared each test with the story's acceptance criteria. FILL IN - confirm.

Decision: FILL IN

Reflection: FILL IN

Responsible person: Harsh Shewraj.

Evidence: FILL IN
