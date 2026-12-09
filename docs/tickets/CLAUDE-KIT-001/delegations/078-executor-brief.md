# 078 — Executor brief: FIND-INT-058, a batch is not judged when `awk` fails

## Role

Executor. Clean session, model sonnet. You do not commit and you do not talk to the human.

## Task

Fix FIND-INT-058 in `src/hooks/claude-code.ts` (worktree `/home/bcalmon/Projects/maestro-wt-phase6`). The finding is `docs/findings/internal/FIND-INT-058-*.md` (read it). The shell preamble function `_hook_commands` (line ~177) extracts `commands[]` with `awk`. When `awk` is absent or fails, the list comes out empty, so a destructive command inside `commands[]` is allowed, while the same command sent as a single `command` is stopped.

Make the preamble fall back, when `_hook_commands` fails (non-zero exit of `awk`), to judging the raw event text, so the guards see the command text as they do for a single command. Concretely: in the `*"commands"*)` branch, if `awk` fails for `list` or `rest`, set `_hook_list` to the raw `$HOOK_INPUT` (and `_hook_flat` to it too) instead of an empty value. Keep the success path byte-for-byte the same. Do not change behaviour when `awk` works.

Also state the limit in `docs/workflow/enforcement-matrix.md` only if it names this gap today (Grep `awk fails` / `commands`); if it does, update it to say the raw event is judged.

## Acceptance criteria

- With a failing `awk` (a PATH whose `awk` exits 1), `guard-destructive` stops a hard reset sent inside `commands[]`, as it does for a single `command`.
- With a working `awk`, every existing hook test passes unchanged.
- A new test in the hook tests (real temporary git repo, installed script, a fake `awk` executable on PATH that exits 1; no mocks of project code) covers: a hard reset in `commands[]` refused; a harmless `commands[]` still allowed.
- FIND-INT-058 is not edited by you; the maestro does it.

## Context

Hooks are generated from `src/hooks/claude-code.ts` and installed as scripts that `maestro setup` writes. The tests that run the installed scripts need `dist` rebuilt: run `npx tsc` before `npx vitest run`. `npm run verify` fails at the version checksum after a `src/` change; this is expected, do not bump, and run `npx tsc --noEmit`, `npx tsc` and `npx vitest run` instead.

## Constraints

- Change files only with Edit and Write. Logs go to `mktemp -d`; do not delete recursively, leave temp paths and report them.
- Do not edit `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `doctor`. No commit, no push, no version bump.
- If a hook or permission blocks an action, stop and report; do not work around it, not even with another tool.
- Do not widen the scope: no other change to the preamble.

## Verification

`npx tsc --noEmit`, `npx tsc`, `npx vitest run`; paste the tail of the output. Show the failing-awk probe result before and after your change if feasible.

## Expected output

A short report: files changed, tests added, test results, probes, anything you could not do.
