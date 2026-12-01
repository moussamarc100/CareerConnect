# CareerConnect Meeting Minutes – Sprint 4

Repository: https://github.com/moussamarc100/CareerConnect

Issue and pull request numbers refer to the repository above.

## Week 8 (Nov 23 – Nov 27): Sprint 4 planning (Sprint 4 in progress)

### Meeting 16 — Monday, November 23, 2026

**Duration:** 60 minutes · **Attendance:** 5/5

**Purpose:** Sprint 3 retrospective and Sprint 4 scope.

**Discussion:**

- What went well: all Sprint 3 stories closed on time; one automated test per acceptance test; the AI tests never call the real API.

- What to improve: most pull requests still land in the last few days; some contribution logs were incomplete at submission.

- Sprint 4 themes: second AI feature (job matching) and a second version of resume feedback, finishing the core features, security hardening, and quality (coverage, static analysis, documentation).

**Updates and assignments:**

| Member           | Update / assignment                                                          |
|------------------|------------------------------------------------------------------------------|
| Moussa Marc      | Propose quality stories (coverage gate, static analysis)                     |
| Wiame Essalahia  | Led the retrospective; propose authentication and session hardening          |
| Harsh            | Draft the Sprint 4 stories                                                   |
| Chaymae Yartaoui | Propose AI job matching and resume feedback v2                               |
| Yasmeen Shelkh   | Propose finishing job search and application tracking; write meeting minutes |

### Meeting 17 — Thursday, November 26, 2026

**Duration:** 50 minutes · **Attendance:** 5/5

**Purpose:** Finalize the Sprint 4 backlog and assign owners.

**Discussion:**

- Harsh created the Sprint 4 stories US#01-SP4 to US#12-SP4 (#90–#101).

- Owners assigned for seven stories; #96, #97, #98, #100 and #101 to be assigned once the first stories are done.

- Agreed the AI features must show validation, privacy and failure handling evidence (#92).

**Updates and assignments:**

| Member           | Update / assignment                                                                                                                   |
|------------------|---------------------------------------------------------------------------------------------------------------------------------------|
| Moussa Marc      | US#03-SP4 AI validation, privacy and failure handling (#92); US#10-SP4 unit tests, coverage and CI gate (#99)                         |
| Wiame Essalahia  | US#04-SP4 authentication and session hardening (#93)                                                                                  |
| Harsh            | Created the Sprint 4 stories (#90–#101)                                                                                               |
| Chaymae Yartaoui | US#01-SP4 AI job matching (#90); US#02-SP4 resume feedback tailored to a job with saved history (#91)                                 |
| Yasmeen Shelkh   | US#05-SP4 finalize job search and listings (#94); US#06-SP4 finalize application submission and tracking (#95); write meeting minutes |

## Week 9 (Nov 30 – Dec 4): Sprint 4 build

### Meeting 18 — Monday, November 30, 2026

**Duration:** 45 minutes · **Attendance:** 5/5

**Purpose:** Progress check and owners for the unassigned stories.

**Discussion:**

- Merged today: US#05-SP4 job search (PR #103), US#06-SP4 application tracking with status timeline (PR #102), and the oxlint static analysis step in CI with a link to the wiki (PR #104).

- US#05-SP4 and US#06-SP4 (#94, #95) closed.

- 10 Sprint 4 stories are still open; discussed owners for #96, #97, #98, #100 and #101.

**Updates and assignments:**

| Member           | Update / assignment                                                         |
|------------------|-----------------------------------------------------------------------------|
| Moussa Marc      | Oxlint step merged (PR #104); continue #92 and #99                       |
| Wiame Essalahia  | Continue #93                                                               |
| Harsh            | Finish the Sprint 3 contribution log and add the Sprint 2 and 3 AI log PDFs |
| Chaymae Yartaoui | Continue #90 and #91                                                      |
| Yasmeen Shelkh   | #94 and #95 merged (PRs #103, #102); write meeting minutes              |

## Future expectations

The team’s next goal is to close Sprint 4: 10 of its 12 stories are still open.

- **Owners:** assign the five stories with no owner yet (#96, #97, #98, #100, #101).

- **AI features:** finish AI job matching (#90) and the second version of resume feedback (#91), with the validation, privacy and failure-handling evidence (#92).

- **Testing and CI:** add the coverage gate to CI (#99) and build on the oxlint step added in PR #104 (#100).

- **Code quality:** every feature goes through a pull request reviewed by at least one other member before merging.

- **Documentation:** complete the open contribution logs (Harsh’s Sprint 3 log still has placeholder rows, and Marc’s Sprint 3 log has no hours) and add Harsh’s Sprint 2 and 3 AI log PDFs to AI_Log/Harsh.

- **Meetings:** keep 2–3 meetings per week, with Yasmeen updating these minutes after each one.

- **Communication:** members raise blockers in the group chat as soon as they appear instead of waiting for the next meeting.
