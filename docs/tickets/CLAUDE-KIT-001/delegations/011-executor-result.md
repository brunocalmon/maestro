## Summary

context-mode removed from the product, with no fallback or compatibility code. `npm run verify` exits 0: Test Files 202 passed (202), Tests 580 passed (580). Baseline at `c707423` was 204 files and 587 tests; the difference is the deleted context-mode test files and tests. Acceptance grep returns nothing. No commit, `git add`, stash, push or branch by the executor. Wiki, `docs/findings/`, `.claude/skills/`, `.claude/agents/` and `node_modules/` not touched.

## Removed

- `src/hooks/upstream.ts` (context-mode hook projection).
- `context-mode` dependency in `package.json`; its lock entries (`node_modules/context-mode` and nested zod), refreshed with `npm install --package-lock-only --ignore-scripts`.
- `context_mode` group in `.maestro/config.yaml` and in the default config in `src/config/schema.ts`.
- Test files: `tests/hooks-context-mode-comando.test.ts`, `tests/hooks-upstream-context-mode.test.ts`, `tests/fixtures/context-mode/` (whole directory).
- Tests inside other files: the two context-mode tests in `tests/setup-dependency-resolution.test.ts`; context_mode assertions in `tests/config-schema.test.ts` and `tests/config-backfill.test.ts`.
- Mirrors: `MAESTRO_BIN_context_mode` line in the 8 `.maestro/hooks/*.sh` and in the 8 `content` strings of `.maestro/extensions.json`; 15 `context-mode-*` entries in `.maestro/install.json`; `ctx_batch_execute` and SPEC-0023 comment text in `resources/hooks/guard-secrets.md`, `.maestro/hooks/guard-secrets.sh` and `extensions.json`.

## Changed

- `src/setup/run.ts`: upstream option, `contextModeHooksJson()`, projection merge and dry-run note removed.
- `src/setup/dependency-resolution.ts`: resolves only code-review-graph.
- `src/hooks/identity.ts` and `src/setup/layout.ts`: `LEGACY_HOOK_NAMES` removed; `isLegacyEntry` takes only the layout hook names.
- `src/doctor.ts`: `NPM_SUBSYSTEMS` empty. `src/doctor/subsystems.ts`: skills and code-review-graph sub-doctors.
- `src/hooks/resolve.ts`, `src/hooks/source.ts`, `src/hooks/claude-code.ts`, `src/doctor/maestro.ts`: comments and messages reworded. `src/doctor/maestro.ts:31` now says "(former direction)".
- Tests: upstream options and fixtures dropped across helpers, shell-guard, doctor, manifest, hooks, setup, extensions and skills tests. Shell-guard constants renamed to `MCP_SHELL` and `MCP_SHELL_BATCH`.
- `.claude/settings.json`: context-mode hook entries removed (kept, as the human decided).
- Version 2.1.39 → 2.1.40.

## Residual

none (for the acceptance paths).

## Unchanged by decision

- `src/hooks/resolve.ts` kept: code-review-graph still uses it.
- Doctor npm-layer loop kept with an empty `NPM_SUBSYSTEMS`, to avoid wider changes.
- Global context-mode install in the user's home: not touched.

## Version

2.1.39 → 2.1.40 (`npm version patch --no-git-tag-version`, once).

## Verification

- Acceptance grep (`context-mode|contextmode|context_mode|ctx_`): no output.
- `.maestro/extensions.json` and `.maestro/install.json`: valid JSON.
- `npm run verify`: exit 0; Test Files 202 passed (202); Tests 580 passed (580).

## Notes (maestro review)

- Three expectations changed, not only removed:
  - `tests/setup-migrate-inline-hooks.test.ts`: legacy entries 7 → 4; the old regex only matched because a hash contained a 7; the new regex checks the real "4 legacy inline entries migrated" text.
  - `tests/doctor-camada-agent-texto.test.ts`: `layer npm` now asserted absent.
  - `tests/doctor-ok.test.ts`: expects one dependency. The maestro's review found the single remaining entry is the python layer, not an npm dependency; the mock keeps a `skills` key that is not checked by the npm loop. Clean-up left for a later decision.
- `package-lock.json` (5 insertions, 539 deletions) also drops transitive dependencies and re-resolves some versions; reviewed.
- Maestro review: grep empty; verify exit 0 at 202/580 confirmed independently.
