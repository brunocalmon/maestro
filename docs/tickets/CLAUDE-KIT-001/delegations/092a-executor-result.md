# Result 092a — executor (sonnet), ADR 0027

Report as returned, shortened. `docs/adr/0027-maestro-ticket-and-progress-index.md` (PROPOSED, 525 lines), a row in `docs/adr/README.md` and in `adr/000-index.md`; the README lines "next ADR" (now 0028) and "ADRs 0018–0027 have no spec or design number" were also updated. No code, no tests.

Encodes Q59 to Q62: `init` (steps I1–I7, sibling temporary folder and rename, delimiters `<!-- maestro:next-session:begin -->` and `<!-- maestro:next-session:end -->`), `progress set` (P1–P4, ordered by phase then category, atomic write), `status` (derived Done/Now/Next, `unknown (<file>: <why>)`), `check` (T1–T4 FAIL, G1–G3 WARN, L1 WARN with the match rule `## YYYY-MM-DD` entry matching `\bphase[ -]?<n>\b`), id resolution without `--ticket` (branch by prefix plus pattern, then the single folder, else exit 2 listing candidates), what it does not change, known limits, two mermaid diagrams.

Open points, each with a recommendation taken as the design: (1) G1 and G2 cite the current branch and worktree, no new `INDEX.md` fields; (2) G3 maps a phase to a branch by the name rule `phase-?<n>`; (3) T2 requires only the four files the tool reads; (4) derived phase states, `Next` = lowest pending phase; (5) `status` exit 2 when the id cannot be resolved; (6) keep `updated` in `PROGRESS.yaml`; (7) the skills' wording is a separate Phase 7 task. Known limit: this repository's branch `feat/claude-kit-phase7` does not match the ticket pattern, so the single-folder rule applies.

Checks: relative links resolve, mermaid brackets balanced, ADR rows match.
