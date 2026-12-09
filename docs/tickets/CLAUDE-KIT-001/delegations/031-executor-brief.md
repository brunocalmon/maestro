## Role

Executor. You implement exactly the task below, test-first. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase4`.

## Task

1. Register three agents in the `.maestro/config.yaml` schema, in an `agents` block: `maestro`, `executor`, `antagonist`, each with `description`, `model`, `tools`, `enabled`.
2. Make `maestro setup` project each enabled declaration to `.claude/agents/<name>.md`.
3. Fix `docs/findings/internal/FIND-INT-025-setup-rerun-drops-install-record-fields.md`.
4. Find the cause of `docs/findings/internal/FIND-INT-010-install-json-version-drift.md`. Report it; do not change `.maestro/install.json`.

## Acceptance criteria

- Defaults are written explicitly in the config: models `inherit` (maestro), `sonnet` (executor, antagonist). A project with an older config gets the block added without losing any existing value.
- maestro tools: `Agent(executor, antagonist), AskUserQuestion, Read, Edit, Write, Bash, Grep, Glob`. executor: `Read, Edit, Write, Bash, Grep, Glob`. antagonist: `Read, Grep, Glob, Bash`, with its instructions limiting Bash to commands that do not modify the repository.
- executor and antagonist have `omitClaudeMd: true` and no `memory` field. Neither definition mentions the other. The executor writes only inside the scope of its briefing. The antagonist is adversarial, writes nothing, answers each of the 9 criteria of spec §5.4 with evidence, returns the verdict to its caller, and says `APPROVED` only with 9 `PASS`.
- Reuse `seedAgentDefaults` and the existing `maestro` config block where they fit; do not leave two places that set the same value. Report what you reused.
- Each projection has a checksum in `install.json`. A file that differs from what maestro last wrote (including one it never wrote) stays as it is; the new projection goes to quarantine and `doctor` reports WARN. `doctor` also reports a difference between the config and the projected file, and never writes.
- A change in the config updates a projected file that was not edited by hand. `enabled: false` projects nothing.
- `setup` does not write an `agent` key into `.claude/settings.json`; it tells the user to start with `claude --agent maestro`.
- Check `omitClaudeMd`, the `Agent(executor, antagonist)` restriction, the tool names and the model aliases against the installed Claude Code. State for each: verified (with how), or not verifiable.
- Tests in temporary directories cover the above and FIND-INT-025. New patch version; `npm run verify` exits 0.

## Context

`docs/workflow/spec.md` (decision D15, roles, §5.4), `docs/adr/` (ADR for D15), `src/agents/`, `src/config/`, `src/setup/` (`templates.ts` shows the additive pattern), `src/doctor/`, `resources/agents/maestro/`. `.claude/agents/maestro.md` in this repository is a hand-written file that must stay untouched. The version gate needs `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`; bump once, after your last source change, if you can.

## Constraints

Only this scope. Do not rewrite `resources/agents/maestro/behavior.md` or `description.md`. Do not add skills, instruction blocks or a `workflow` config block. Do not run `maestro setup` on this repository or on `$HOME`, and do not edit this repository's `.maestro/` or `.claude/`. No global installs. Do not commit or push.

## Verification

`npm run verify` (redirect to a scratchpad file, read the end). `git status --short`.

## Expected output

At most 30 lines: files changed, criteria not met or partly met, the verification table of Claude Code fields, test counts, the cause of FIND-INT-010, choices made where the spec was silent, out-of-scope problems.
