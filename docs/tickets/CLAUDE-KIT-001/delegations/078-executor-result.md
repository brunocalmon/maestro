# 078 — Executor result

Agent: sonnet, about 50k tokens. FIND-INT-058 fixed in `src/hooks/claude-code.ts`.

- Deviation from the brief, accepted: the raw event alone was not judged (guards match at a command position), so on `awk` failure the list is the raw event with each `"` turned into a newline (`tr`); `_hook_flat` is the raw event. Over-splits and judges every string; fails closed, only when `awk` is broken.
- Test added in `tests/hooks-guard-command-position.test.ts` (installed script, fake `awk` that exits 1): hard reset in `commands[]`, plain and in an object, refused; `["ls","pwd"]` allowed. It failed before the fix.
- Maestro: 2.1.86, `npm run verify` exit 0, 179 files, 1585 tests. FIND-INT-058 archived.
- Leftover: one empty scratch directory under the system temp directory.
