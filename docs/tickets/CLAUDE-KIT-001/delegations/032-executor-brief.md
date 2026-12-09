## Role

Executor. You implement exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase4`.

## Task

Write five workflow skills and make `maestro setup` deliver them to `.claude/skills/` in a target project: `ticket-init`, `ticket-analyze`, `ticket-tdd`, `ticket-verify`, `delegate`. If a name collides with an existing skill, say so.

## Acceptance criteria

Each skill is in English, short, and states: when to use it, the steps, the exit criterion and the gates. What each does:

- `ticket-init`: creates the ticket worktree and branch (one per ticket, prefix `feat/`), after checking that local `main` equals `origin/main` (0 ahead, 0 behind), fast-forwarding first if not and stopping if that is impossible; copies `docs/_template/` to `docs/<ticket-id>/` without turning the ADR format file into an ADR of the ticket (spec §5.3); sets the mode (`full` or `local`); does the Cold Start when the task already exists; opens the grilling.
- `ticket-analyze`: the Maestro, Executor, Antagonist cycle for analysis: the executor writes the wiki and atomic ADRs, the antagonist validates, clean session on every call, the Maestro records the verdict in `AUDIT.md`, at most 3 rounds then the human; the human gate `ANALYSIS -> APPROVED`.
- `ticket-tdd`: the same cycle for implementation: RED with real data or canonical fixtures matching the ADR schema, failing for the right reason, minimal GREEN, validation in a local container, evidence in the LOGBOOK. It refers to the existing `tdd` skill and does not repeat it.
- `ticket-verify`: the cycle for verification. `full`: draft PR, CI and bot watching, deploy health, E2E in 3 layers (response, logs, persistence), review, merge. `local`: delivery checklist and local demonstration. Includes the Sentinel as a schedulable procedure (D14) and closing the ticket.
- `delegate`: requires the orchestration plan approved by the human (escalation table, cheapest model, recorded in `AUDIT.md`) before any briefing; the 7-section briefing from `docs/_template/delegations/briefing.md`; clean session; independence between executor and antagonist; records in `docs/<ticket-id>/delegations/` and `AUDIT.md`; limit of 3 rounds.

In every skill, or stated once where each skill points to it: nothing outside the scope (record in `FINDINGS.md`); no step closes without updating the wiki; never display secrets; Cold Start before acting on an existing task; the documentation conventions; the ADR format of spec §5.3 prevails over the installed `domain-modeling` skill; the antagonist rules of spec §5.4 (mandatory by default; skip and override only when optional).

Every skill that can end a session or a phase ends with, in this order: a **Wayfinder** block (current state; gaps and risks; 2 or 3 next steps, one marked `[Recommended]`) and a fenced **next-session prompt** that a fresh session can run without chat history (ticket, worktree path, state, files to read, next action).

Delivery: additive and consistent with how the other delivered files treat user edits: a missing skill is written, an edited one is never overwritten, `doctor` reports the difference and writes nothing. Tests in temporary directories cover blank project, second run, edited skill. New patch version; `npm run verify` exits 0.

## Context

`docs/workflow/spec.md` is the source; where it is silent, do not invent a rule: report it. `resources/templates/` are the delivered templates. `resources/skills/maestro-extension-creator/` and `src/skills/deliver.ts` show how a bundled skill is delivered today; check whether it overwrites. `src/setup/templates.ts` is the additive pattern. Configurable settings for branch prefix, ADR location and optional antagonist do not exist yet. There is no `maestro ticket` command yet; the skills must not call one.

## Constraints

Only this scope. Do not change instruction blocks, agent definitions, templates or the behavior of `maestro-extension-creator`. Do not run `maestro setup` on this repository or on `$HOME`. No global installs. Do not commit or push. Bump the version once, after your last source change.

## Verification

`npm run verify` (redirect to a scratchpad file, read the end). `git status --short`.

## Expected output

At most 25 lines: files, criteria not met or partly met, points where the spec was silent or ambiguous and what you did, test counts, out-of-scope problems.
