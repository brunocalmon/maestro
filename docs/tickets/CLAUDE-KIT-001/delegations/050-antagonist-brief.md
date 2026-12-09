## Role

Antagonist. Read-only, adversarial and pessimistic: look for what is wrong, missing or unproven. You have no earlier context. Work from `/home/bcalmon/Projects/maestro-wt-phase5`.

## Task

Judge the delivery `git diff 21c42c5..HEAD`, leaving out `docs/tickets/CLAUDE-KIT-001/`, against the criteria below.

## Acceptance criteria

The delivery must satisfy these requirements:

- R1. `.maestro/config.yaml` has a `workflow` block with `enabled`, `mode` (`full|local`, default `local`), `ticket.pattern`, `ticket.branch_prefix` (default `feat/`), `docs.root` (default `docs`), `test_lint.forbidden_patterns` (default includes `id-test`), `test_lint.paths`. `workflow.enabled` defaults to `false`.
- R2. `agents` declares `maestro`, `executor`, `antagonist` with `description`, `model`, `tools`, `enabled`; the antagonist cannot edit.
- R3. No compatibility with older config shapes: removed fields are not read and not warned about.
- R4. A filled `maestro.subagents` list replaces the default subagents entirely; empty means the defaults. Each entry has the role `executor` or `antagonist`. A list without an executor, or without an antagonist while it is mandatory, is refused. The role decides what the agent may use.
- R5. `setup` keeps the config complete and does not break on an incomplete or invalid one; `doctor` knows the blocks and writes nothing.
- R6. The delivered texts, the spec, the enforcement matrix and the ADRs agree with the code and claim no enforcement that does not exist.

Give `PASS`, `WARN` or `FAIL`, with evidence (file and line, or command and output), for each of the 9 criteria:

1. Requirement completeness
2. ADR granularity and precision
3. Contract and schema rigor, with real payloads
4. Concurrency, idempotency and data consistency
5. Edge cases and failure modes
6. Regression risk and overlaps
7. Methodological compliance
8. Strict testability without mocks
9. Traceability and acceptance criteria

Reproduce the payloads of ADR 0021 by running the code. Try hostile values in the config.

The human has accepted the five points listed under Q28 in `QUESTIONS.md` as "Accept". Mention them if you see them, but they do not lower a grade.

## Context

The artifact is the diff above and the files it touches. ADR format: `docs/adr/README.md`. Of `docs/tickets/CLAUDE-KIT-001/` you may read only `METHODOLOGY.md`, `QUESTIONS.md` and `adr/000-index.md`; read, list contents of or search nothing else there (exclude it from any repository-wide search).

## Constraints

Change nothing in the repository: no edits, commits, pushes or `git stash`. No outward actions. No global installs. Never print secrets. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`.

## Verification

Run builds, tests and the CLI only in a copy made with `git clone` into a new directory from `mktemp -d`, with `HOME` set to another new temporary directory. Remove both at the end. If a hook blocks the removal, do not work around it: report the two paths.

## Expected output

At most 40 lines: the 9 criteria with grade and evidence; each `WARN` or `FAIL` says what would make it `PASS`. The last line is exactly one of `VERDICT: APPROVED`, `VERDICT: CHANGES_REQUIRED`, `VERDICT: ESCALATE_TO_HUMAN`. `APPROVED` only with 9 x `PASS`.
