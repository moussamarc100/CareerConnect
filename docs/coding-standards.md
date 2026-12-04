# Coding standards

These are the rules the team follows and that the tools check.

## Tools
| Where | Command | What it checks |
| --- | --- | --- |
| `server/` | `npm run lint` | oxlint (correctness errors fail the build, suspicious patterns warn) |
| `pages/` | `npm run lint` | oxlint with the React plugin (rules of hooks is an error) |
| `server/` | `npm run test:coverage` | all tests; fails below 70% line coverage |
| both | `npm audit --audit-level=high` | known vulnerable dependencies |
| GitHub | CodeQL (`.github/workflows/codeql.yml`) | security queries, on every push and pull request to `main` |

## Rules
1. **Every route checks login first** (`requireLogin`), then the role, then ownership, then the request body. Authorization is checked before validation, so a forbidden user learns nothing about the input rules.
2. **No secrets in the repository.** Keys and the session secret live in `server/.env` (git-ignored). `server/.env.example` lists every variable.
3. **Validate on the server** even when the form validates too. Return a clear message and the right status (400 invalid, 401 not logged in, 403 not allowed, 404 not found, 409 conflict, 429 too many requests).
4. **Never reveal more than needed** in an error. Login says "Incorrect email or password" for both a wrong email and a wrong password.
5. **AI output is untrusted.** Parse it, check it against a schema, cut its length, and never show a raw model answer. Label every AI result "AI-generated".
6. **Unused variables and catch parameters are removed** (`catch {` when the error is not used). Variables that are intentionally ignored start with `_`.
7. **Small functions with a comment saying why**, not what. Pure functions (like `recruiterStats.js`, `passwordRules.js`) are preferred because they are easy to test.
8. **A change is not done without a test** that fails without it.

## Known accepted warnings
See [static-analysis/final.md](static-analysis/final.md).
