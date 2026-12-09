## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase5`.

## Task

Bring the delivered texts and the project documents up to date with two things the code now does, record the decision in ADR 0021, and fix one generated text.

1. `.maestro/config.yaml` has a `workflow` block. Read `src/config/schema.ts` (`defaultWorkflowSettings`) and `src/config/workflow.ts` for its keys, defaults and diagnosis.
2. A non-empty `maestro.subagents` list replaces the default `executor` and `antagonist` entirely; each entry has the role `executor` or `antagonist`. Read `src/agents/subagents.ts` and `src/agents/project.ts` for the exact rules.

The fix: when the list has no antagonist (allowed only with `workflow.antagonist.mandatory: false`), the section that `subagentSection` in `src/agents/project.ts` generates for the maestro still tells it to delegate to an antagonist. It must instead say there is none: the human's approval closes the gate, and the skip is recorded with its reason in `AUDIT.md` under "Skips and overrides".

## Acceptance criteria

1. For a list with no antagonist, the generated section does not tell the maestro to delegate to one and says what happens instead. A list with both roles still maps each role to its names. A test covers both, and you saw the new case fail before the change.
2. The texts under `resources/` (workflow rules, the five workflow skills, the maestro's `behavior.md` and `description.md`, and any template or runbook that states the same things) take each configurable value from its `workflow.*` key and name the default: antagonist mandatory, mode, ADR directory, ticket documents root, branch prefix, ticket pattern, split PRs. `ticket-init` offers the configured mode as the default and the human still decides.
3. The same texts hold when the subagents have other names, or when there is no antagonist and it is optional. `executor` and `antagonist` may stay as role names.
4. No text claims that something enforces or reads a key when no code does. Check this in `src/` for every such claim; today only `antagonist.mandatory` changes what the code does.
5. `docs/workflow/spec.md` documents the `workflow` block and the `maestro.subagents` list (shape, real example, rules, what happens on invalid input), no longer says that these settings do not exist, and nothing in it contradicts the code (check RF-27, §5.11 and D15 among others). `docs/workflow/enforcement-matrix.md` matches.
6. ADR 0021 records the decision that the list replaces the defaults entirely, with the `workflow` settings it depends on, in the format of `docs/adr/README.md`, status `PROPOSED`, with real payloads. The README index and its next number are updated. Where ADR 0021 changes what an earlier ADR states (check 0011, 0015, 0019), the earlier ADR gets a short pointer to it; its decision is not rewritten.
7. New patch version; `npm run verify` exits 0.

## Context

Decided by the human, to be reflected as is:
- No compatibility with older config shapes: removed fields are not read and not warned about.
- `maestro.subagents` filled means only those subagents; empty means the defaults. No merge.
- `workflow.enabled` defaults to `false`.

`scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`. The repository language is English (`en_US`). Tests that check delivered texts are in `tests/`.

## Constraints

Only this scope; do not add, remove or rename config keys, and do not change code other than the fix above. Keep edits to the delivered texts short: they are read by agents on every use. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 20 lines: files changed, each criterion pass or fail, test counts, choices you made that the briefing did not settle, out-of-scope problems.
