## Role

antagonist

## Task

Audit the analysis of ticket CLAUDE-KIT-002 (documents only, no code exists yet) against the 9 criteria below.

## Acceptance criteria

Contract (the three decisions the artifact must carry, unchanged):

- C1: `maestro config sync` detects `project.prog_lang`, `runtime`, `package_manager` and `test_framework` from files of the repository, fills only empty values, never overwrites a filled one (reports the difference), keeps comments, prints each change; a second run changes nothing; an unreadable config is not written.
- C2: `maestro context` is read-only, prints one line per drift (empty detectable `project` value, filled one that differs, missing `agents` or `workflow` block, unreadable config) and one reminder line with the fix; nothing with no drift; exit 0.
- C3: a `session-start` hook adds the output of `maestro context` to the session only when `agent_type` is `maestro`; it never writes or blocks; silent with no `maestro` binary; the `agent_type` field is stated as an unverified assumption.
- C4: acceptance criteria are binary, each with how to verify it.

| # | Criterion | Result |
|---|---|---|
| 1 | Completeness of requirements | `PASS` · `WARN` · `FAIL` |
| 2 | Granularity and precision of the ADRs (no mixed decisions) | `PASS` · `WARN` · `FAIL` |
| 3 | Rigor of contracts/schemas and real payloads | `PASS` · `WARN` · `FAIL` |
| 4 | Concurrency, idempotency, data consistency | `PASS` · `WARN` · `FAIL` |
| 5 | Edge cases and failure modes | `PASS` · `WARN` · `FAIL` |
| 6 | Regression risk and overlaps | `PASS` · `WARN` · `FAIL` |
| 7 | Methodological conformance (`METHODOLOGY.md`) | `PASS` · `WARN` · `FAIL` |
| 8 | Strict testability without mocks | `PASS` · `WARN` · `FAIL` |
| 9 | Traceability and acceptance criteria | `PASS` · `WARN` · `FAIL` |

## Context

The artifact:

- `docs/tickets/CLAUDE-KIT-002/`: `INDEX.md`, `OVERVIEW.md`, `REQUIREMENTS.md`, `ARCHITECTURE.md`, `METHODOLOGY.md`, `REFERENCES.md`, `adr/000-index.md`.
- `docs/adr/0035-config-sync-fills-empty-project-values.md`, `0036-context-reports-config-drift.md`, `0037-session-start-hook-gives-context-to-the-maestro.md`.

Sources you may check the claims against: `src/config/`, `src/cli.ts`, `src/hooks/`, `src/setup/`, `resources/hooks/`, `tests/`, `docs/findings/internal/FIND-INT-070-config-yaml-is-static.md`, `docs/rfcs/config-agents-skills-docs-lifecycle.md`.

Do not read `docs/tickets/CLAUDE-KIT-002/AUDIT.md`, `LOGBOOK.md` or any `delegations/` file other than this briefing.

## Constraints

- Read-only: write nothing inside the repository. Never read `.env` or print a secret.
- Outward actions allowed: none.
- Temporary files: only in the directory printed by `maestro task tmp new --branch feat/CLAUDE-KIT-002` (its last line); never `mktemp -d`.
- Evidence for your verdicts goes in your answer, never only in `/tmp`.

## Verification

```bash
maestro ticket check --ticket CLAUDE-KIT-002
git diff 40d2c36 --stat
```

## Expected output

The table of the 9 criteria, one verdict each with evidence, then `VERDICT: APPROVED | CHANGES_REQUIRED | ESCALATE_TO_HUMAN`. `FAIL` only for an unmet contract item or a reproduced critical finding; `WARN` is a suggestion that blocks nothing. `APPROVED` with no `FAIL`; `CHANGES_REQUIRED` only with a `FAIL`, listing the items.
