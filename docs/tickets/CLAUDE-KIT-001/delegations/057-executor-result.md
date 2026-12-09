# Result 057 — executor

## Report

- `commands[]` is now read string by string with `awk` in the hook preamble (2.1.71); new `tests/hooks-commands-list.test.ts`.
- Criteria pass; 14 of the 18 new tests failed before the fix. 169 files, 1063 tests.
- Caveats: `awk` is new in the preamble (`guard-secrets` already used it); run on mawk only, not the macOS awk.
- Out of scope: a list of objects reaches the guards with its last `command` only; in `guard-secrets` a here-document in one batch command hides the later ones; `_hook_str` relies on a GNU `sed` extension, so on macOS the guards are likely inert.

## Maestro review

- Source diff read. `npm run verify`: exit 0, 169 files, 1063 tests.
- Probe: the batch after `]` is now denied. Reproduced two reported gaps: a list of objects with the secret read first is allowed (FIND-INT-047), and a here-document followed by a secret read is allowed (FIND-INT-048). The macOS one is not verified (FIND-INT-049).
