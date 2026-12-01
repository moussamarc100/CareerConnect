# AI feature: recommended jobs

## What it does
A job seeker opens the Recommended page and sees the open jobs that fit their resume and profile best, ranked from best to weakest. Each job has a match level (Strong, Good or Possible) and a short reason. The list is labelled AI-generated.

## How it works
1. The server reads the job seeker's primary resume text and profile (skills, experience, education).
2. Candidate jobs are the open jobs the seeker has not applied to. A withdrawn application does not count as applied. At most 40 candidates are sent to the AI.
3. The prompt (version v1) wraps the candidate and the jobs as data, and asks for a JSON answer with a job id, a level and a reason.
4. The answer is checked before anything is shown. Job ids that do not exist, or that are closed or archived, are dropped. Levels must be high, medium or low. Reasons are cut at 300 characters. At most 10 jobs are kept.
5. If the AI times out, is not configured, or gives an answer with nothing usable, the server ranks the jobs by keyword overlap with the resume and profile, and shows a notice saying the AI was not used.

## Endpoint
`GET /api/jobs/recommended` (add `?refresh=1` to ask the AI again)

| Case | Result |
| --- | --- |
| Logged out | 401 |
| Not a job seeker | 403 |
| No resume text and an empty profile | 400, with a message asking to upload a resume or complete the profile |
| No open jobs | 200, empty list and a message, AI not called |
| AI failure | 200, keyword fallback and a notice |
| Asked again within 10 seconds | 429 |

The route is mounted before `/api/jobs/:id` so "recommended" is never read as a job id.

## Cost and abuse limits
- Results are cached in memory for 10 minutes per user. The cache is dropped when the resume, the profile or the list of candidate jobs changes.
- A user can trigger a new AI call at most once every 10 seconds. Parallel requests share one AI call.
- The API key stays in `server/.env`, which is not committed.

## Known limits
- The AI reasons are only guided by the prompt. The server cannot check that a reason is true.
- The cache and the rate limit live in memory, so they reset when the server restarts.

## Files
- `server/utils/jobMatching.js`: prompt, validation, keyword fallback, cache and rate limit
- `server/routes/recommendedJobs.js`: the endpoint
- `server/tests/jobMatching.test.js`: unit and acceptance tests
- `pages/src/RecommendedJobs.jsx` and `RecommendedJobs.css`: the page