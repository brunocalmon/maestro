# 062 — executor result: `guard-destructive` on a second line

Recorded by the maestro from the executor's report, then checked.

## Delivered (2.1.75)

- `guard-destructive` rewrites a multi-line command to one shell command per line before judging it; the enforcement matrix says what still gets through.
- `tests/hooks-destructive-multiline.test.ts`, kept from delegation 061: 68 tests, 42 of them failing before the fix.

## Limits

- Not stopped: a later line inside `bash -c`, `eval` or `ssh host '…'`; a here-document that reaches a shell indirectly.
- Only `mawk` exercised.

## Reported out of scope

- `then`, `sudo` or `VAR=x` before a destructive command on one line is not stopped (reproduced by the maestro: FIND-INT-056).

## Maestro check

- `npm run verify`: exit 0, 174 files, 1255 tests.
- Probe with synthetic events: 7 stop and 4 allow cases as expected; a 2000-line command takes 179 ms.
- Observation for the adversarial review: if `awk` fails, the judged text is empty and only the database check still sees the command.
