# 111 — executor result: alias, setup refusal, compatibility matrix

Status: delivered and verified by the orchestrator.

## Changes

- `src/setup/alias.ts` (new), `src/setup/run.ts`, `src/cli.ts`: `.maestro/state/user.yaml` with `alias:`; `--alias <name>` and a terminal prompt; the suggestion never comes from a string containing `@`; a linked worktree falls back to the main checkout's file; an invalid `--alias` exits 2.
- `src/docs/record.ts`, `src/docs/command.ts`: `docs new` takes author and participants from the alias.
- `src/setup/run.ts`: without target evidence, `setup` exits 1 and writes nothing. `tests/setup-detect.test.ts` and `tests/aprovacao-sem-alvo.test.ts` expected exit 0 and were updated.
- `docs/workflow/compatibility.md` (new), linked from `docs/workflow/README.md`.
- `src/extensions/router.ts`: one sentence on the `Records:` line.

## Verification (orchestrator)

`npx tsc` passes. `npx vitest run`: 2030 passed, 5 failed (2035). The 5 are in `tests/budget.test.ts` and `tests/cycle-timings.test.ts`, which need the record that `npm run verify` writes.

## Left open

- `executeSetup` in `src/mcp/tool.ts` shapes a result with exit code other than 0 as a success and passes no alias. Added to step 112.
- The alias prompt has no end-to-end test; the executor drove it once through a pseudo-terminal in a temporary repository.
- `--dry-run` is covered in `runSetup` only; the CLI has no `--dry-run` for `setup`.
