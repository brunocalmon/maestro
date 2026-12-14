# Delegation 010 — antagonist result

**Model:** sonnet. **Verdict:** `CHANGES_REQUIRED`, HEAD `cc20420`. `npm run verify` exit 0 (211 files, 2415 tests).

| # | Criterion | Result |
|---|---|---|
| 1 | `config sync` behaves as ADR 0035 | `PASS` |
| 2 | `context` behaves as ADR 0036 | `WARN` |
| 3 | The hook behaves as ADR 0037 | `PASS` |
| 4 | No data loss | `PASS` |
| 5 | Edge cases and failure modes | `WARN` |
| 6 | No regression | `FAIL` |
| 7 | Tests use real data and would fail | `WARN` |
| 8 | GREEN minimal, in style, in scope | `WARN` |
| 9 | Traceability, verify, version | `PASS` |

## Failure, reproduced

The strict UTF-8 check sits in the shared read (`src/config/yaml.ts`), so every reader of a non-UTF-8 config now ignores it, not only the writers. `readWorkflow` falls back to the defaults. With a Latin-1 comment and `workflow.docs.root: documentation`: base `ticket check` gives 29 OK, 0 FAIL; HEAD gives `FAIL R1 docs/tickets/PROJ-1/ does not exist` without naming the config; `setup` creates a second docs tree under `docs/` (it does print the `not read` line).

Required: readers honour `workflow` as at base; the strict refusal stays in the paths that write the config; a test with a Latin-1 config and a custom docs root for `ticket check` and `setup`; ADR 0035 says the rule is about writing.

## Warnings

- `project: !!binary` or `!!timestamp`: `context` suggests `sync`, which refuses.
- A BOM in `package.json` gives no detection evidence, with no message.
- No test covers a reader of a non-UTF-8 config.

VERDICT: CHANGES_REQUIRED
