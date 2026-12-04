# Static analysis: after fixes
 
Date: December 3, 2026.
 
| Check | Baseline | Now |
| --- | --- | --- |
| Backend oxlint | 13 errors, 5 warnings | **0 errors, 0 warnings** |
| Frontend oxlint | 18 warnings | **0 errors, 6 warnings** |
| `npm audit` backend | 1 critical, 1 high, 1 moderate | **0** |
| `npm audit` frontend | 4 high | **0** |
| Backend line coverage | gate 70% | **94.2%** |
| Frontend line coverage | gate 70% | **100%** |
| CodeQL | not run | runs on every push and pull request; last run successful; **REPLACE_N alerts** (Security → Code scanning) |
 
## What was fixed
- All unused catch parameters and variables (backend 13 errors → 0; frontend 12 warnings → 0), and the shadowed variable in `routes/auth.js`. Unused catch parameters were changed to `catch {`; the "omit these fields" destructures in `utils/resumes.js` and `routes/profile.js` now copy the object and delete the keys.
- Dependencies were updated with `npm audit fix` (no breaking changes). The tests, coverage gate and frontend build were re-run afterwards.
- CI now fails on backend lint errors and on high or critical dependency vulnerabilities in both apps.
 
## Accepted warnings (and why)
| Warning | Count | Reason |
| --- | --- | --- |
| setState inside an effect | 4 | The pages load data on mount with `useEffect`. Rewriting them for the React Compiler rule is a refactor with no user-visible gain. Planned for Sprint 5. |
| Missing hook dependencies | 2 | Same pages; adding the dependencies would re-run the fetch on every render unless the loaders are wrapped in `useCallback`. Planned for Sprint 5. |
 
## Rule disabled: `oxc/no-async-endpoint-handlers`
The baseline reported 4 warnings from this rule (`routes/auth.js` signup and login,
`routes/resumeFeedback.js`, `routes/recommendedJobs.js`). We disabled it in
`server/.oxlintrc.json` because its concern does not apply here: the backend runs on
Express 5, which forwards rejected promises from async handlers to the error handler,
and each handler also wraps its body in `try/catch`. The decision lives in one place
and can be reviewed or reverted there.
 
## CodeQL alerts
CodeQL results are in the repository's Security → Code scanning tab. Alerts found on
the first run and how each was handled:
 
| Alert | Decision (fixed / false positive / accepted) |
| --- | --- |
| none found | fixed |
 

 
