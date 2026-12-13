# Delegation 004 — antagonist result

**Model:** sonnet. **Verdict:** `CHANGES_REQUIRED`. `npm run verify` exit 0 in a clone at `00e20af` (2388 tests).

| # | Criterion | Result |
|---|---|---|
| 1 | `config sync` behaves as ADR 0035 | `FAIL` |
| 2 | `context` behaves as ADR 0036 | `FAIL` |
| 3 | The hook behaves as ADR 0037 | `PASS` |
| 4 | No data loss | `FAIL` |
| 5 | Edge cases and failure modes | `FAIL` |
| 6 | No regression | `PASS` |
| 7 | Tests use real data and would fail | `WARN` |
| 8 | GREEN minimal, in style, in scope | `WARN` |
| 9 | Traceability, verify, version | `PASS` |

## Failures, each reproduced

1. `config sync` drops a comment: `x: &e ""` then `prog_lang: *e # keep me`, with `tsconfig.json`; exit 0 and the comment is gone (`src/config/sync.ts:35`).
2. A self-referencing value (`prog_lang: &a [*a]`) gives `TypeError: Converting circular structure to JSON` with a stack in `context` (`src/config/context.ts:32`, exit 1) and `config sync` (`sync.ts:59`).
3. A failed write truncates the config and reports "not written": under `ulimit -f 1` with `SIGXFSZ` ignored, a 6123-byte file was left with 1024 bytes (`sync.ts:77`, in-place `writeFileSync`). A full disk takes the same path; not run.

## Warnings

- Two of 12 mutations survived: `false` treated as empty in `detect.ts`; `2>/dev/null` removed from the `.js` branch of the hook.
- ADRs 0035 to 0037 gained behaviour after they were accepted (contracts, not decisions).
- `project: !!binary` or `!!timestamp`: `context` advises `sync`, which then fails.
- `prog_lang: !!null ""` is refused with the anchor message.
- A comment under an empty key moves onto the key's line.
- A write turns CRLF into LF and rewrites `012` as `12`.
- A `package.json` with a BOM gives no evidence, silently.

VERDICT: CHANGES_REQUIRED
