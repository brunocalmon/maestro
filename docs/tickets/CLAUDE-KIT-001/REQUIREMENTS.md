---
ticket: CLAUDE-KIT-001
mode: full
status: IMPLEMENTING
updated: 2026-12-07
---

# Requirements

## Functional and non-functional requirements

They are defined once, in the [workflow spec](../../workflow/spec.md):
RF-01 … RF-28 in §3.1 and RNF-01 … RNF-15 in §3.2. What enforces each one is in
the [enforcement matrix](../../workflow/enforcement-matrix.md).

## Acceptance criteria per phase

Translated from the task prompt (external, see [`REFERENCES.md`](REFERENCES.md)).
Phase 0 criteria are in [`OVERVIEW.md`](OVERVIEW.md), "Phase 0 — items,
deliverables and gate". Every phase ends at a human gate. The prompt also puts an
antagonist review before each gate; in this repository
[ADR 0018](../../adr/0018-working-agreement-pair-and-phase-gate.md) governs when the
antagonist runs. Later decisions that change a criterion are noted under it.

`$MAESTRO` below means the CLI built from the working tree
(`node <worktree>/dist/cli.js` after `npm run build`), not the `maestro` on the
PATH.

### Phase 1 — Claude-only cleanup

1. `npm run verify` is green, or equal to the baseline with the difference explained.
2. This search returns no unjustified occurrence, and the command and its output are in `LOGBOOK.md`. False positives (pagination `cursor`, "models" meaning Claude models, `pi` inside words) are listed there, not "fixed". `skills-lock.json` is untracked, so it is read from the `main` checkout.

   ```bash
   LOCK=/home/bcalmon/Projects/maestro/skills-lock.json
   [ -f "$LOCK" ] || { echo "ERROR: $LOCK missing; use a literal list of .claude/skills/<name> exclusions" >&2; exit 1; }
   EXCL=$(jq -r '.skills | keys[] | ":(exclude).claude/skills/" + .' "$LOCK") || exit 1
   git grep -n -i -E 'antigravity|\bagy\b|windsurf|copilot|gemini|codex|goose|openai|ollama|recommend|\bpi\b|cursor|maestro models|src/models' -- . \
     ':(exclude)docs/tickets/CLAUDE-KIT-001/' ':(exclude)docs/adr/*-claude-only.md' ':(exclude)docs/findings/' \
     ':(exclude).claude/worktrees/' ':(exclude)docs/archive/' ':(exclude)node_modules' ':(exclude)dist' \
     ':(exclude)package-lock.json' $EXCL
   ```

3. `docs/tickets/CLAUDE-KIT-001/inventory-claude-only.md` is complete: what was removed, what was kept and why, including the destiny of `plan`, `run`, `report`, telemetry and the briefing of the previous product.

### Phase 2 — Migrate `specs/`

Superseded on 2026-12-07: the scope was redefined ([`OVERVIEW.md`](OVERVIEW.md),
"Phase 2 — redefined scope"). Original criteria:

1. `specs/` no longer exists in the worktree.
2. `docs/archive/specs/README.md` replaces the index.
3. No tracked file references `specs.md` (removing the ignored copy in `main` needs approval, otherwise it is reported).
4. No broken reference (the search is empty outside `docs/archive/`).
5. `npm run verify` is green and `LOGBOOK.md` is updated.

### Phase 3 — Workflow spec in the repository

1. `docs/workflow/` has the adapted spec, the updated diagrams and the enforcement matrix.
2. `docs/adr/` has the ADRs for D10–D17 and the correspondence table.
3. No mention of another IDE, external agent or local model.

The criteria approved for this phase are in `AUDIT.md`, "Orchestration plan — Phase 3".

### Phase 4 — Kit content delivered by `setup`

1. In an empty temporary project, `$MAESTRO setup` creates `docs/_template/` (with `delegations/`), `how-to/`, the five skills and the three agents in `.claude/agents/`, projected from `config.yaml`.
2. Running it again neither duplicates nor overwrites.
3. An edited template or agent keeps the edit on the next run; the new agent projection goes to quarantine and `doctor` warns.
4. `doctor` reports divergence without writing.
5. Tests cover all of the above and `npm run verify` is green.
6. This Wiki is compared with the delivered templates and adjusted where it differs.

### Phase 5 — `workflow` and `agents` config blocks

1. Tests cover the schema, reading an old config (including removed fields and the old profile schema), completeness and `doctor`.
2. `npm run verify` is green.

### Phase 6 — Enforcement hooks

1. `setup` installs the four hooks in a temporary project (five if `guard-fresh-session` is feasible as a hook).
2. Tests and `npm run verify` are green.
3. The enforcement matrix is updated with what is really guaranteed, including the result of the `guard-fresh-session` verification.

### Phase 7 — `maestro ticket init|status|check`

1. Unit and integration tests, in an isolated root, for each verification, with passing and failing cases.
2. End to end in a temporary project with `$MAESTRO`: `setup`, `ticket init`, `ticket check` green, corrupt a file, `ticket check` fails with a clear message.
3. `npm run verify` is green.

The `AUDIT.md` verification accepts a recorded skip of an optional antagonist, or
a recorded override of its verdict, and the ADR verification follows the
configured location (`QUESTIONS.md`, Q7, Q9, Q14, Q17).

### Phase 8 — Operating guide and docs

1. The guide is complete and verified by running it.
2. The documentation agrees with the code.
3. The Phase 1 search still has no unjustified occurrence.
4. The section "How the Maestro delegates" is present.

### Phase 9 — Final verification and delivery

1. `npm run verify` is green, or equal to the baseline with the difference explained.
2. Both end-to-end runs (empty and existing project) are executed and logged.
3. The enforcement matrix is final.
4. The Phase 1 search has no unjustified occurrence.
5. The PR description is prepared and the PR is not opened. Overridden by `QUESTIONS.md`, Q1 and Q2: the maestro opens the PR.
6. The final report is delivered; the gate includes the antagonist verdict and `AUDIT.md` of all phases.

## Task life cycle (`maestro task open|close`)

Decision: [ADR 0025](../../adr/0025-task-life-cycle.md); guide:
[task life cycle](../../workflow/task-life-cycle.md). Tests: `tests/task-open.test.ts`,
`tests/task-close.test.ts`.

| Id | Requirement | ADR 0025 | Tests |
| --- | --- | --- | --- |
| R1 | `open`: default branch, equal to origin, clean, verify green, only then `git worktree add` and a confirmation; stops at the first FAIL; never rewrites history | Decision, `open` (A0-A6) | `opens the worktree on a healthy main`, `A1 fails off the default branch`, `A2 fails when main is behind`, `A2 fails when main is ahead`, `A2 fails with the git error when the fetch fails`, `A2 fails when origin has no default branch`, `A3 fails on a dirty tree`, `A4 failing verify`, `A4 without --verify`, `A5 refuses an existing branch`, `A5 refuses an existing path`, `A6 fails honestly`, `an invalid branch name`, `P7` (open), `D1` (dangling symlink; failed `worktree add` removes its branch), `D2` (path inside the primary), `D4` (verify without git location variables), `D5` (`@`, `refs/`) |
| R2 | `close`: branch merged, default fast-forwarded, verify green, only then removal; a failing verify removes nothing and prints the origin-and-issue instruction | Decision, `close` (F1-F3) | `fast-forwards, verifies, cleans up`, `F1 fails when the branch is not merged`, `F1 fetch failure`, `P1`, `F2 fails on a diverged local main`, `F3 failing verify`, `F3 without a verify command`, `D4` (verify and gh without git location variables) |
| R3 | removal never uses `--force`, `-D` or `rm -rf`; refuses a dirty worktree, unpushed commits, a dirty primary, the primary, a parent of it, any path under `.claude/worktrees/` (resolved), a worktree holding ignored files, a branch not merged into origin's default (before anything moves), another stale registration when the worktree is gone; handles a worktree already gone; a refusal removes nothing | Decision, `close` F4 preflight | `F1b refuses a dirty worktree`, `F1b refuses a worktree under .claude/worktrees/`, `F1b refuses unpushed commits`, `F1b says so ... when git cannot count`, `F1b refuses the primary repository itself`, `F1b refuses a path that is a parent`, `F1b refuses a dirty primary repository`, `F1b refuses a branch that is not merged into the local default`, `P5`, `F5: a path below a symlink`, `is idempotent when the worktree directory is already gone`, `D3` (typo path, other branch, the real prunable case), `D6` (a refusal leaves the default branch untouched; F1 stays first) |
| R4 | each step prints `OK <id>` or `FAIL <id>`; `--help`, unknown flags exit 2, a failed step exits 1 | Contracts and payloads | `--help prints usage and exits 0` (open and close), `an unknown flag or a missing required flag`, `a second close after success exits 1 at F1` |
| R5 | tests use real git repositories, no mocks, one fresh temporary directory per run; every FAIL path covered | Validation criteria | all of the above; F5 failures: the six `maestro task close: F5 confirmation` tests; the only stand-in is a `gh` executable answering `MERGED` |
| R7 | `task tmp new` creates a directory in a per-project root (`<realpath of TMPDIR or /tmp>/maestro-<uid>/<8 hex of the real git common dir>`, 0700 root and parent, marker with that path; a relative `TMPDIR` is refused); `task tmp clean` removes only what is inside it and `close` F6 only the directories carrying the label of the branch (`taskLabel`: simplified name plus 6 hex of the sha1 of the exact branch; `tmp new --branch`) with `fs.rm`, never follow a symlink (also `--path`), and refuse a root that is a symlink, open to group or others, has no marker or another repository's marker, and a `--path` outside it, removing nothing (FIND-INT-065) | Decision (F6), Known limits | `tests/task-tmp.test.ts` (all), `F6 removes the project temporary root contents`, `an F6 failure does not undo F4` |
| R6 | ADR, workflow doc, rules block, agent behavior and skills agree with the code and list the known limits | Consequences, Known limits | not a test: checked by the antagonist (`AUDIT.md`) |

Map of the findings of the antagonist rounds to tests (round 2 list: `delegations/085-antagonist-result.md`; round 3: `delegations/088-antagonist-result.md`; fixes by `delegations/089-executor-brief.md`):

| Finding | Test names |
| --- | --- |
| D1 failed `worktree add` leaves a branch | `tests/task-open.test.ts`: `D1: a dangling symlink ...`, `D1: when git worktree add fails ...` |
| D2 path inside the primary | `tests/task-open.test.ts`: `D2: a worktree path inside the primary repository ...`, `D2: a symlink that leads into the primary ...` |
| D3 typo path prunes | `tests/task-close.test.ts`: the three `D3:` tests |
| D4 `GIT_DIR` inherited | `D4:` in `tests/task-open.test.ts` and the two in `tests/task-close.test.ts` |
| D5 `@`, `refs/...` | `tests/task-open.test.ts`: `D5: the branch name ... is refused at A0` |
| D6 guards after F2 | `tests/task-close.test.ts`: the four `D6:` tests |
| D7 docs omit two limits | not a test: `docs/workflow/task-life-cycle.md`, "Known limits" |
| R3-1 ignored files destroyed | `tests/task-close.test.ts`: `R3-1: a worktree holding an ignored file is refused ...` |
| R3-2 `--path` symlink dereferenced | `tests/task-tmp.test.ts`: `R3-2: --path that is a symlink to a sibling ...`, `--path that is a symlink inside the root to outside removes the link only` |
| R3-3 bare repositories share a root | `tests/task-tmp.test.ts`: `R3-3: two bare repositories in one parent ...` |
| R3-4 global prune | `tests/task-close.test.ts`: `R3-4: another stale registration makes a gone worktree a refusal ...`, `R3-4: closing an existing worktree leaves another stale registration in place` |
| R3-5 root mode | `tests/task-tmp.test.ts`: `R3-5: a root or a parent open to group or others is refused ...` |
| R3-6 relative and symlink `TMPDIR` | `tests/task-tmp.test.ts`: `R3-6: a relative TMPDIR is refused ...`, `R3-6: a TMPDIR that is a symlink is resolved ...` |
| R3-7 F6 scope (unique label per exact branch) | `tests/task-close.test.ts`: `R3-7: F6 removes only the directories labelled with the branch ...`, `R3-7: the label is the simplified branch plus 6 hex ...`, `R3-7: close of feat/x keeps the directories of Feat_X, feat-x, a plain --label feat-x and the default label`, `R3-7: a branch named tmp does not take the default-label directories`; `tests/task-tmp.test.ts`: `R3-7: tmp new --branch <name> ...` |
| R3-8 squash decided late | `tests/task-close.test.ts`: `F1b refuses a branch that is not merged into the local default (a squash merge ...)` (asserts the default branch did not move) |
| R3-9 order, F3 test, missing tests | `tests/task-close.test.ts`: `R3-9: the step ids are printed in order ...`, `R3-9: an F3 failure never reaches F6 ...`; `tests/task-tmp.test.ts`: `R3-9: a marker that is a directory, or a symlink ...` and the R3-5, R3-6, R3-2, R3-3 tests above |
| N1 deadlock after a prune or remove | `tests/task-close.test.ts`: the four `N1:` tests (two stale registrations, a prune, then close completes; `worktree remove` before close; another stale registration neither refused nor pruned; a typo path still refused) |
| N2 ignored `node_modules` unusable | `tests/task-close.test.ts`: the four `N2:` tests (ready command in the refusal, both spellings, a `.env` stays protected, strict parsing and help) |
| N3 docs | not a test: ADR 0025, `docs/workflow/task-life-cycle.md` (F6 scope, unique label, N1 recovery, `--allow-ignored`, known limits) |
| N4 repository moved | not a test: harmless orphaned root, in "Known limits" of both docs |

Known limits the requirements accept (ADR 0025): a second `close` fails at F1; a
squash merge is refused by the preflight; `open` has no automatic rollback after A5 (a failed `worktree add` does remove its own branch); the unpushed check can fail falsely; the real `gh` is untested; `git worktree prune` is global, so `close` prunes only when the worktree is gone and its registration is the only prunable one.

## Ticket commands (`maestro ticket init|progress set|status|check`)

Decision: [ADR 0027](../../adr/0027-maestro-ticket-and-progress-index.md). Tests: `tests/ticket-init.test.ts`,
`tests/ticket-progress.test.ts`, `tests/ticket-status.test.ts`, `tests/ticket-check.test.ts`, `tests/ticket-adopt.test.ts`, `tests/ticket-hardening.test.ts` (fixtures: `tests/ticket-fixtures.ts`).

| Id | Requirement | ADR 0027 | Tests |
| --- | --- | --- | --- |
| T-1 | `init`: validates id and mode (exit 2), refuses a missing template and an existing folder, file or dangling symlink, copies the template without the ADR example through a staging folder, sets the four front matter lines, writes the empty `PROGRESS.yaml` and `NEXT-SESSION.md` byte for byte, renames at the end; stops at the first FAIL; never touches git | `init` (I1-I7) | `creates the ticket folder, one OK line per step, then the next-step line`, `I1 refuses a missing flag, a bad id, a bad mode ...`, `I2 refuses a missing template ...`, `I3 refuses an existing folder, file or dangling symlink ...`, `I4 copies the template without the ADR example ...`, `I5 replaces the four front matter lines whole ...`, `I5 refuses a template INDEX.md missing a key ...`, `I6 creates the empty PROGRESS.yaml ...`, `I6 records the chosen mode ...`, `leaves no temporary folder behind and touches no git state`, `works from a subfolder of the worktree`, `uses workflow.docs.root and workflow.ticket.pattern ...` |
| T-1a | `init --adopt` (FIND-INT-066): `--adopt` is a strict switch and refuses `--mode` (exit 2); checks A1 (folder of its own) and A2 (`INDEX.md` with the ticket and a valid mode) then creates only a missing `PROGRESS.yaml` and `NEXT-SESSION.md`, appends an empty block to one without markers, refuses one marker, leaves everything else byte for byte; atomic; idempotent; no git | `init --adopt` (A1-A5) | all of `tests/ticket-adopt.test.ts` |
| T-2 | `progress set`: strict flags (exit 2), strict reader, replaces in place or inserts in order (phase numeric, category bytes), any status to any status, `updated` rewritten, atomic write that keeps the old file on failure, no LOGBOOK or INDEX write | `progress set` (P1-P4) | all of `tests/ticket-progress.test.ts`: `adds an entry ...`, `replaces the status ...`, `orders by phase ...`, `a status that did not change prints unchanged ...`, `any status to any status ...`, `leaves no temporary file ...`, `P3 a failed write keeps the old file intact ...`, `P1 ...` (three), `P2 ...` (three), `resolves the ticket with --ticket ...`, `is not writing LOGBOOK.md or INDEX.md` |
| T-3 | `status`: the Wayfinder line for line; prompt copied verbatim; `unknown (<file>: <why>)` for every datum it cannot read; `none` for an empty list; phase states derived; read only, exit 0 once the ticket resolved | `status` | `tests/ticket-status.test.ts`: `prints the Wayfinder of the ADR, line for line`, `copies the prompt ... byte for byte`, `drops only the leading and trailing blank lines`, `accepts delimiters with leading and trailing spaces`, `prints unknown ... for the prompt ...`, `prints the three phase lines as unknown ...` (two), `prints unknown for each INDEX.md datum ...`, `prints Branch as unknown on a detached HEAD`, `prints Clean tree as no (N changed)`, `prints (linked) in a linked worktree`, `derives the phase states ...`, `prints none, not unknown ...`, `writes nothing and exits 0 ...`, `rejects unknown flags ...` |
| T-4 | ticket id found by `--ticket`, then the branch (case-sensitive), then the single folder, else exit 2 listing the candidates; a bad `--ticket` is exit 2, one without a folder exit 1 | How the ticket id is found | `describe("how the ticket id is found")`: the seven tests `1:` to `4:` |
| T-5 | `check`: T1-T4 FAIL, G1-G3 and L1 WARN; every step runs; `not checked` WARN when an input failed; summary line; exit 0 with no FAIL, 1 otherwise, 2 on usage; read only | `check` | `tests/ticket-check.test.ts`: `prints every step as OK ...`, `does not stop at the first FAIL ...`, `WARNs alone keep exit 0`, `is read only ...`, `exit 2 on a usage error ...`, T1 (two), T2 (two), T3 (17 `FAILs on ...` plus `accepts a valid file ...`), T4 (two), G1 and G2 (three), G3 (four), L1 (six) |
| T-6 | surface: `ticket` is a registered command with usage and `--help` for each subcommand; outside git exit 2; no `--force`, `-D` or `rm -rf` in the code | Conventions | `is a registered command, listed by the top-level help`, `an unknown or missing subcommand is a usage error ...`, `outside a git working tree it exits 2 and says so`, `tests/mcp-surface.test.ts` and `tests/setup-surface.test.ts` (command lists) |
| T-7 | hardening of 094 (A-1 to A-8): phase bounded to 0-999999 in writer and reader; ids with `/`, `\`, `.`, `..` refused whatever the pattern; `--help` only in flag position; T1/T2 FAIL on a directory or an unreadable file and `status` says `not a readable file`; symlinked `PROGRESS.yaml` / `NEXT-SESSION.md` refused (P2, A4); `adopt` A4 WARN on reversed or repeated markers; A5 names the files already written; duplicate front matter key and CRLF are named FAILs | `ticket` (all subcommands) | all of `tests/ticket-hardening.test.ts` |
| T-8 | hardening of 097 (B-1 to B-3) and concurrency: a FIFO (any non-regular file) as `INDEX.md`, `PROGRESS.yaml` or `NEXT-SESSION.md` is never opened and is `not a readable file` in `check`, `status`, `init --adopt` and `progress set`; a front matter key named like an `Object.prototype` member is an ordinary key; CRLF on the closing `---` line is named CRLF; parallel `progress set` never loses an update silently: one takes the lock `PROGRESS.yaml.lock`, a loser exits 1 with `FAIL P1 another maestro ticket progress set is writing ...; nothing was written`, a lock of a dead process (or an empty one older than 10 s) is cleared by the tool | `ticket` (all subcommands), `progress set` | `tests/ticket-hardening.test.ts`: `describe("B-1 ...")` (3 FIFO tests), `describe("B-2 ...")` (5 keys), `describe("B-3 ...")` (2), `describe("parallel progress set")` (5) |

## Global acceptance criteria

1. No mention of another IDE or agent runtime, external agent, local model or `recommend` in files maintained by Maestro (except `docs/archive/**`); the Phase 1 search also covers `recommend`.
2. `specs/` is removed; `specs.md` is not referenced (removing it from `main` needs approval); history is kept in `docs/archive/specs/`; no broken reference. See the note under Phase 2.
3. `maestro setup` delivers the templates (including `delegations/` and the briefing template), runbooks, the five skills (`ticket-init`, `ticket-analyze`, `ticket-tdd`, `ticket-verify`, `delegate`), the `workflow` instruction block and the hooks, idempotently and without overwriting edits.
4. An orchestration plan is approved and recorded in `AUDIT.md` before each delegation; defaults `executor: sonnet`, `antagonist: sonnet`, `maestro: inherit`.
5. The three agents are registered in `config.yaml` and projected to `.claude/agents/` (checksum, quarantine, `doctor` detects divergence); the antagonist is read-only.
6. A clean session is enforced by a hook (`guard-fresh-session`) or, if that is not feasible, by a check, with the limitation documented honestly.
7. Briefings and results are recorded in `docs/tickets/CLAUDE-KIT-001/delegations/` and verdicts in `AUDIT.md`; the task Wiki is maintained (every page listed in `INDEX.md`, `LOGBOOK.md` up to date).
8. `config.yaml` is always complete, with the `workflow` and `agents` blocks; old configs (including the old profile schema) stay valid.
9. `maestro ticket init|status|check` work, with tests (14 verifications, including the approved orchestration plan); `doctor` runs the check of the active ticket, validates `.claude/agents/` against `config.yaml`, and fails without an approved plan or with a model above the default without approval.
10. Hooks are inactive by default and proven to do nothing outside an active ticket.
11. The operating guide (empty and existing project) uses commands that were really run.
12. The enforcement matrix is honest about what is `hook`, `check`, `skill` and `not covered`.
13. `npm run verify` is green (or equal to the baseline with the difference explained); no test writes into the real repository.
14. Every non-trivial decision is recorded in `docs/adr/`; every out-of-scope finding in `docs/findings/internal/`.

Acceptance criteria are checked at each phase gate; see `METHODOLOGY.md`.
