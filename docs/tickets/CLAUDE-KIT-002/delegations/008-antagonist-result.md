# Delegation 008 — antagonist result

**Model:** sonnet. **Verdict:** `CHANGES_REQUIRED`, HEAD `5417a81`. `npm run verify` exit 0 (211 files, 2410 tests).

| # | Criterion | Result |
|---|---|---|
| 1 | `config sync` behaves as ADR 0035 | `FAIL` |
| 2 | `context` behaves as ADR 0036 | `WARN` |
| 3 | The hook behaves as ADR 0037 | `PASS` |
| 4 | No data loss | `FAIL` |
| 5 | Edge cases and failure modes | `WARN` |
| 6 | No regression | `PASS` |
| 7 | Tests use real data and would fail | `PASS` |
| 8 | GREEN minimal, in style, in scope | `PASS` |
| 9 | Traceability, verify, version | `PASS` |

## Failure, reproduced

`config sync` corrupts a config that is not UTF-8. With `tsconfig.json` and a Latin-1 config (bytes `0xE7 0xE3` in a comment, `0xE9` in `framework`), it exits 0 with `1 value(s) written` and each of those bytes becomes U+FFFD. The guards in `src/config/sync.ts` compare text that was already decoded. Required: refuse to write when the bytes are not valid UTF-8 (`isUtf8` of `node:buffer`), one line, exit 1, with a test that compares bytes.

## Warnings

- A comment below an empty key can move onto the written value's line; ADR 0035 does not list this.
- `project: !!binary` or `!!timestamp`: `context` reports empty keys and suggests `sync`, which refuses with a library message.
- The `EACCES` refusal prints the path of the temporary file.
- A BOM in `package.json` gives no evidence.

VERDICT: CHANGES_REQUIRED
