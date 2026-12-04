# Steps that can only be done on GitHub

These cannot be done from the code. Someone with admin rights does them once.

1. **Branch protection on `main`** (Settings → Branches): require a pull request, require 1 approval, require the **CareerConnect CI** check to pass, and block force pushes.
2. **Code scanning** (Settings → Code security): enable Dependabot alerts and confirm the **CodeQL** workflow runs. After the first run, copy the alert count into `docs/static-analysis/baseline.md`.
3. **Labels and board:** make sure every Sprint 4 issue has a label, an assignee and is on the project board.
4. **Meeting minutes:** add a file to `Meeting_Minutes/` after each meeting, describing what was actually discussed.
