# AI feature: recommended jobs (job matching)

Issue: US#01-SP4 (#90). Validation evidence: US#03-SP4 (#92).

## 1. Purpose

A job seeker opens the **Recommended** page and sees the open jobs that fit their resume and profile best, ranked from best to weakest. Each job has a match level (Strong, Good or Possible) and a short reason written to the candidate. The list is labelled AI-generated.

The problem it solves: with many postings, a seeker scrolls through everything; this surfaces the handful worth reading first.

## 2. Inputs

| Input | Where it comes from | Limits |
| --- | --- | --- |
| Profile fields | `profiles.json`: headline, location, skills, experience, education, bio | Only these six fields; name, email, phone and links are never included |
| Resume text | Extracted from the primary resume (same extractor as resume feedback) | First 6,000 characters; missing or unreadable resume is skipped silently |
| Candidate jobs | Open jobs the seeker has not applied to (a withdrawn application does not count as applied) | At most 40 jobs; each description cut at 300 characters |
| Prompt version | Constant in `server/utils/jobMatching.js` | `v1` |

If there is no resume text and the profile is empty, the request is refused with 400 before any AI call.

## 3. Prompt and model configuration

- Same client and model as resume feedback (`server/utils/aiClient.js`, `gemini-3.5-flash-lite` by default, JSON response mode, 60 s timeout, 3 attempts on 503).
- **Response schema:** `{ recommendations: [{ jobId, level, reason }] }`, with `level` restricted to `high | medium | low`.
- **Prompt (v1):** role (experienced recruiter), rules (at most 10 jobs, copy ids exactly, never invent ids or facts, judge only skills, experience, education, location and job type, *never age, gender, name or nationality*), then the candidate between `=== CANDIDATE START/END ===` markers and the jobs between `=== JOBS START/END ===` markers, each with the instruction to treat the content as data only.

## 4. Expected output

From Gemini:

```json
{ "recommendations": [ { "jobId": "job-12", "level": "high", "reason": "Your React and Node.js projects match this front-end role in Montreal." } ] }
```

From the API (`GET /api/jobs/recommended`):

```json
{
  "source": "ai",
  "aiGenerated": true,
  "promptVersion": "v1",
  "generatedAt": "2026-12-03T18:20:11.000Z",
  "notice": null,
  "jobs": [ { "id": "job-12", "title": "...", "company": "...", "location": "...", "type": "...", "salaryRange": null, "deadline": "", "level": "high", "reason": "..." } ]
}
```

`source` is `ai`, `keyword` (fallback) or `none` (no open jobs).

## 5. Validation strategy

`parseRecommendations()` checks every answer before it is shown:

1. Code fence removed, text must be JSON with a `recommendations` array.
2. A job id that is not in the candidate list is dropped (the model cannot invent or resurrect closed jobs). Duplicates are dropped.
3. `level` must be one of the three allowed values; `reason` is trimmed and cut at 300 characters; an empty reason drops the item.
4. At most 10 items are kept. If nothing survives, the answer is invalid and the keyword fallback is used.

Tests: `server/tests/jobMatching.test.js` (prompt content, validation, fallback, cache, rate limit, endpoint cases) and the AT3/AT4/AT5/AT6 tests in `server/tests/aiSafety.test.js`. Results of the edge-case runs are in [validation-report.md](validation-report.md).

## 6. Limitations

- The reasons are only guided by the prompt; the server cannot verify that a reason is true. The UI says: *"AI recommendations can be wrong."*
- At most 40 candidate jobs are sent, so with a very large job board the oldest postings beyond that are not considered by the AI (they still appear in normal search).
- The keyword fallback is simple word overlap after removing stop words; it does not understand synonyms.
- The cache and the rate limits live in memory and reset when the server restarts.

## 7. Privacy considerations

- **Minimum data:** the prompt contains only the six profile fields listed above and the resume text. Name, email, user id, phone and LinkedIn URL are never sent (test AT5 in `aiSafety.test.js` asserts this on the real prompt).
- **Fairness instruction:** the prompt forbids using age, gender, name or nationality; only skills, experience, education, location and job type may be judged.
- **Transparency:** the AI-generated badge and a notice under the list say that the profile, resume text and job list are sent to Google's Gemini service.
- **Secrets:** same `GEMINI_API_KEY` handling as resume feedback; nothing is committed.
- **Storage:** results are cached in memory for 10 minutes per user and never written to disk.

## 8. Failure handling

| Situation | What the user sees | HTTP |
| --- | --- | --- |
| Logged out | 401 | 401 |
| Recruiter account | "Only job seekers can get recommended jobs." | 403 |
| No resume text and empty profile | "Please upload your resume or complete your profile to get recommended jobs." | 400 |
| No open jobs | Empty list with "There are no open jobs to recommend right now." (AI not called) | 200 |
| AI not configured, timeout, HTTP error, invalid or empty answer | The same jobs ranked by keyword overlap, with the notice "AI recommendations are not available right now, so these jobs are ranked by matching keywords…" and no AI badge | 200 |
| Keyword fallback finds nothing | "We could not find open jobs that share keywords with your profile…" | 200 |
| New refresh less than 10 s after the previous one | "Please wait a few seconds before asking for new recommendations." | 429 |
| More than 10 refreshes (`?refresh=1`) in one hour | "You have reached the limit of 10 AI requests per hour…" with `Retry-After` | 429 |

Cost and abuse controls: results are cached for 10 minutes per user and the cache is dropped when the resume, profile or candidate list changes; parallel requests share one AI call; only explicit refreshes count against the hourly AI limit, normal page loads are served from the cache.

## Files

- `server/utils/jobMatching.js` – prompt, validation, keyword fallback, cache and short-interval limit
- `server/routes/recommendedJobs.js` – the endpoint (mounted before `/api/jobs/:id` so "recommended" is never read as a job id)
- `server/middleware/aiRateLimit.js` – hourly per-user AI limit (applied to refreshes)
- `server/tests/jobMatching.test.js`, `server/tests/aiSafety.test.js` – tests
- `pages/src/RecommendedJobs.jsx` and `RecommendedJobs.css` – the page
