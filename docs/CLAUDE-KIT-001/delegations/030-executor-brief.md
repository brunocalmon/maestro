## Role

Executor. You implement exactly the task below, test-first. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase4`.

## Task

Make `maestro setup` deliver documentation templates and runbooks to a target project.

1. Create `resources/templates/` with the ticket wiki templates, in English: `INDEX.md`, `OVERVIEW.md`, `REQUIREMENTS.md`, `ARCHITECTURE.md`, `METHODOLOGY.md`, `adr/000-index.md`, `adr/0001-decision-template.md`, `QUESTIONS.md`, `FINDINGS.md`, `REFERENCES.md`, `LOGBOOK.md`, `AUDIT.md`, `delegations/000-README.md`, `delegations/briefing.md`. `setup` delivers them to `docs/_template/` in the target project.
2. Create two runbook templates, `how-to/local.md` and `how-to/docker.md`, delivered by `setup` to `how-to/` in the target project.

## Acceptance criteria

Content:
- `INDEX.md` has the front matter of `docs/workflow/spec.md` decision D13 and a navigation table with `METHODOLOGY.md` directly below `ARCHITECTURE.md`.
- `ARCHITECTURE.md` and `METHODOLOGY.md` carry the documentation conventions of the spec: spec-first wiki style, reading order, SVG in `visuals/` versus Mermaid, atomic ADRs, the repository's configured language.
- `delegations/000-README.md` explains the names `NNN-<role>-brief.md` and `NNN-<role>-result.md` and the 7-section contract: Role, Task, Acceptance criteria, Context, Constraints, Verification, Expected output. `delegations/briefing.md` is the template of that contract.
- `FINDINGS.md` has `## Out-of-Scope Bug Findings` and the finding contract (type, evidence, new ticket?, before/after merge, instructions).
- `adr/0001-decision-template.md` has the ADR fields and status values of spec §5.3.
- `AUDIT.md` and the antagonist part of the briefing template carry the 9 criteria exactly as listed in spec §5.4.
- Each template has clear placeholders, ready tables and short instructions for the agent. Do not invent rules that the spec does not state.
- The runbooks teach the use of `${VAR}` environment variables without ever printing values, and leave clear gaps for build, tests, containers, logs and database queries.

Behavior:
- Additive writes: a missing file is written; an existing file is never overwritten (same policy as `seedAgentDefaults`).
- Checksums of delivered files are recorded in `.maestro/install.json`, and `maestro doctor` reports a divergence without writing or repairing anything.
- Tests, in a temporary directory, cover: a blank project receives every file; a second run changes nothing; an edited file stays edited and `doctor` reports it; a project whose `docs/` already has content comes out with that content intact.
- A new patch version, and `npm run verify` exits 0.

## Context

Spec: `docs/workflow/spec.md`. Setup code: `src/setup/` (`layout.ts`, `run.ts`, `write.ts`, `record.ts`). Doctor: `src/doctor/`. `package.json` already ships `resources/`. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`. ADRs of a ticket live in `docs/adr/` by default, and the ticket's `adr/000-index.md` links to them.

## Constraints

Only this scope. Do not add skills, agents, instruction blocks or config keys. Do not run `maestro setup` on this repository or on `$HOME`; run it only against temporary directories. No global installs. Do not commit or push. Follow the style of the surrounding code. Report out-of-scope problems; do not fix them.

## Verification

`npm run verify` (redirect to a scratchpad file, read the end). `git status --short`.

## Expected output

At most 30 lines: files added and changed, each acceptance criterion that is not met or only partly met, test counts, points where the spec was silent or ambiguous and what you chose, out-of-scope problems found.
