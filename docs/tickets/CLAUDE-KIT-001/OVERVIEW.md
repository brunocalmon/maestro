---
ticket: CLAUDE-KIT-001
mode: full
status: IMPLEMENTING
updated: 2026-12-07
---

# Overview

## Problem

The Maestro (`@brunocalmon/maestro`) still carries code, docs and tests from
other IDEs, external agent CLIs, local models (Ollama, `recommend`) and an
earlier multi-agent orchestration (SPEC-0016 to SPEC-0020). The target is a
Claude Code–only product with a simple 3-agent workflow kit (maestro, executor,
antagonist) whose rules are enforced by hooks and deterministic checks where
technically possible, and documented as behavioral elsewhere.

## Phases

0. Baseline and preparation (grilling, wiki, delegation review). Items below.
1. Claude-only cleanup (inventory first, approval gate, then removal).
2. Reconcile the docs and findings with what Phase 1 removed (see "Phase 2" below). Redefined 2026-12-07: the original item, "Migrate `specs/` to `docs/` (archive, no content rewrite)", is superseded, because `specs/` was removed in `0367690`.
3. Workflow spec inside the repo (`docs/workflow/`), ADRs in `docs/adr/` (D10–D17 and 0018–0020).
4. Kit content delivered by `setup` (templates, runbooks, skills, agent registry, rules block). Includes the config registration of the three agents (Q19). Also: the rules block must carry the phase-transition mechanics as a standing rule (see FINDINGS.md, FIND-INT-016).
5. `workflow` config block (the agent registration moved to Phase 4, Q19).
6. Enforcement hooks.
7. `maestro ticket init|status|check`, with the progress index `PROGRESS.yaml` (Q21) and the Wayfinder and next-session prompt printed by `status` (Q20).
8. Operating guide and docs.
9. Final verification and delivery. Mode `full` (QUESTIONS.md Q1, Q2): maestro opens the PR as a draft after the Phase 0 gate, pushes at each phase gate, marks the PR ready for review at the end, and notifies the human, who reviews on GitHub.

## Phase 0 — items, deliverables and gate

Goal: know the real state before changing anything. Source: the task prompt (external, see `REFERENCES.md`).

Items (numbering as in the task prompt):

- **0.** Orchestration plan (escalation table) presented to the human and approved before any delegation. Recorded in `AUDIT.md` under `## Plano de orquestração`.
- **1.** Confirm worktree, branch and that the session runs as `maestro`. Check the branch name against the repository convention; on divergence, record a finding and do not rename the branch (FIND-INT-007).
- **2.** Run `npm run verify` as the baseline; record the result in `LOGBOOK.md`. A red baseline is a finding, not a fix (FIND-INT-006).
- **3.** Executor delegation: read-only investigation of code and tests (answers to the questions listed in the task prompt, item 3). Maestro records the answers in `LOGBOOK.md`.
- **4.** Create this Wiki (`INDEX.md` lists every page), `delegations/`, `AUDIT.md`, and the baseline entry in `LOGBOOK.md`.
- **5.** Grilling: one question at a time, each with a recommended answer, until no ambiguity is left. Recorded in `QUESTIONS.md`.
- **6.** Untracked files in the `main` checkout (`.dev-bootstrap-built-sha`, `MULTI_AGENT_ORCHESTRATION_PLAYBOOK.md`): read by absolute path, read-only, reported to the human. Destination of the playbook: Q3.
- **7.** Antagonist review of the baseline, the Wiki and the grilling answers, under the 9 criteria of `METHODOLOGY.md`. Maximum 3 rounds.

Deliverables (all in `docs/tickets/CLAUDE-KIT-001/` unless noted):

- approved orchestration plan in `AUDIT.md`;
- baseline in `baseline-verify.txt` and `LOGBOOK.md`;
- item 3 answers in `LOGBOOK.md`;
- this Wiki, indexed by `INDEX.md`;
- `QUESTIONS.md` with no open question;
- antagonist results and verdicts in `delegations/` and `AUDIT.md`;
- new findings in `docs/findings/internal/` and listed in `FINDINGS.md`.

Done when (acceptance criteria, each checkable by a file read):

1. the orchestration plan is approved and present in `AUDIT.md`;
2. the baseline is recorded in `LOGBOOK.md`;
3. the item 3 answers are in `LOGBOOK.md`;
4. `INDEX.md` lists every page of this Wiki;
5. `QUESTIONS.md` has `## Open` set to `_None._`;
6. the last antagonist round returns `VERDICT: APPROVED` in `AUDIT.md`, or the verdict is `ESCALATE_TO_HUMAN` and the human has decided;
7. every new finding is in `docs/findings/internal/` and listed in `FINDINGS.md`.

Gate: the human says "go". Before the gate, maestro presents (a) what was done, (b) evidence, (c) the antagonist verdict summary from `AUDIT.md`, (d) new findings, (e) a Wayfinder block (current state, gaps and risks, 2–3 next steps, one marked `[Recommended]`).

## Phase 2 — redefined scope (approved by the human, 2026-12-07)

Docs only; no change in `src/` or `resources/`. Source: FIND-INT-013.

1. Mark the original Phase 2 as superseded here, and fix the stale branch and "Wiki not committed" statements.
2. Correct the "Status" section of `README.md`.
3. Archive FIND-INT-005 and FIND-EXT-001.
4. Update the evidence of FIND-INT-009 and FIND-INT-011, and the "spec do maestro" wording in `docs/findings/README.md`.
5. Remove the three `/specs.md` entries from `.gitignore`.

Not touched: archived findings and past delegation records.

## Phase 3 — scope (approved by the human, 2026-12-07)

The workflow spec in English under `docs/workflow/` (spec, visuals, enforcement matrix), ADRs 0010–0020 in `docs/adr/`, and the Wiki pages and findings that follow. Scope and acceptance criteria: `AUDIT.md`, "Orchestration plan — Phase 3". Decisions: `QUESTIONS.md`, Q7–Q17; the comment in `src/extensions/router.ts` is left to Phase 4 (Q15).

## Phase 4 — delegation cost (human instruction, 2026-12-07)

The Phase 4 orchestration plan applies these; it still needs approval before the first delegation.

1. The model is chosen per task. Mechanical tasks (search, inventory, counts, link checks, edits where the file and the text are already defined) use `haiku`. Writing specs or ADRs, translating requirements and stating what the code does use `sonnet`, as does the antagonist.
2. The antagonist is called only where tests do not cover the deliverable and an error is costly (`METHODOLOGY.md` rule 8 still applies: each call and each skip is recorded).
3. All corrections of one round go in a single short brief that names the passages to read. Each delegation is still a new session.

## Declared scope

- In scope: files maintained by the Maestro (`src/`, `resources/`, `docs/`, `scripts/`, `tests/`, root).
- Out of scope: vendored third-party skills (`.claude/skills/*` from others), `node_modules/`, `docs/findings/archived/`, `docs/archive/` content (frozen history).
- Out of scope in this iteration: restructuring `AGENTS.md` / `.agents/skills` (follow-up, category G).

## Scope

The files the branch may change, as `maestro ticket check` reads them (C9): each
text between backticks is a glob. It states the declared scope above, plus what
the tool installed in this repository and the CI workflow. The ticket folder is
always in scope.

- Product: `src/**`, `resources/**`, `tests/**`, `scripts/**`
- Documentation: `docs/**`, `how-to/**`, `README.md`, `AGENTS.md`
- Package: `package.json`, `package-lock.json`, `.version-checksum.json`
- Installed by `maestro setup`: `.maestro/**`, `.claude/settings.json`, `.claude/agents/*.md`, `.claude/skills/delegate/*`, `.claude/skills/ticket-*/*`
- CI: `.github/workflows/*`

## Working branch

One branch and worktree per phase (`METHODOLOGY.md`, rule 9). Phase 5: `feat/claude-kit-phase5` in worktree `/home/bcalmon/Projects/maestro-wt-phase5`.
`main` is never changed.
