# Static analysis: after fixes

Date: December 3, 2026.

| Check | Baseline | Now |
| --- | --- | --- |
| Backend oxlint | 13 errors, 5 warnings | **0 errors, 4 warnings** |
| Frontend oxlint | 18 warnings | **0 errors, 6 warnings** |
| `npm audit` backend | 1 critical, 1 high, 1 moderate | **0** |
| `npm audit` frontend | 4 high | **0** |
| Backend line coverage | gate 70% | **94.2%** |
| Frontend line coverage | gate 70% | **100%** |
| CodeQL | not run | runs on GitHub, results to be added |

## What was fixed
- All unused catch parameters and variables (backend 13 errors → 0; frontend 12 warnings → 0), and the shadowed variable in `routes/auth.js`. Unused catch parameters were changed to `catch {`; the "omit these fields" destructures in `utils/resumes.js` and `routes/profile.js` now copy the object and delete the keys.
- Dependencies were updated with `npm audit fix` (no breaking changes). The tests, coverage gate and frontend build were re-run afterwards.
- CI now fails on backend lint errors and on high or critical dependency vulnerabilities in both apps.

## Accepted warnings (and why)
| Warning | Count | Reason |
| --- | --- | --- |
| Async Express handler | 4 | The handlers use `await` (Argon2, the AI call) and wrap everything in `try/catch`, so a rejected promise cannot escape. Express 5 also forwards rejected promises to its error handler. |
| setState inside an effect | 4 | The pages load data on mount with `useEffect`. Rewriting them for the React Compiler rule is a refactor with no user-visible gain. Planned for Sprint 5. |
| Missing hook dependencies | 2 | Same pages; adding the dependencies would re-run the fetch on every render unless the loaders are wrapped in `useCallback`. Planned for Sprint 5. |
