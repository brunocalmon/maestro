## Role

antagonist

## Task

Verify the implementation of ticket CLAUDE-KIT-002 against the contract and the 9 criteria below, by running it.

## Acceptance criteria

Contract: AC-01 to AC-10 of `docs/tickets/CLAUDE-KIT-002/OVERVIEW.md`, and the Decision and contracts of ADRs 0035, 0036 and 0037.

| # | Criterion | Result |
|---|---|---|
| 1 | `config sync` behaves as ADR 0035 | `PASS` · `WARN` · `FAIL` |
| 2 | `context` behaves as ADR 0036 | `PASS` · `WARN` · `FAIL` |
| 3 | The hook behaves as ADR 0037 | `PASS` · `WARN` · `FAIL` |
| 4 | No data loss: a hand-written config survives, nothing is written when it should not | `PASS` · `WARN` · `FAIL` |
| 5 | Edge cases and failure modes: no stack trace, one-line refusals | `PASS` · `WARN` · `FAIL` |
| 6 | No regression in existing commands and hooks | `PASS` · `WARN` · `FAIL` |
| 7 | Tests use real data and no mocks, and would fail if the behaviour broke | `PASS` · `WARN` · `FAIL` |
| 8 | GREEN is minimal and in the style of the code, within scope | `PASS` · `WARN` · `FAIL` |
| 9 | Traceability: every AC has a test or a check, `npm run verify` passes, version bumped | `PASS` · `WARN` · `FAIL` |

## Context

- The artifact: `git diff 9fba1ca..HEAD -- src tests resources docs/adr docs/findings package.json .version-checksum.json`.
- `docs/adr/0035-*.md`, `0036-*.md`, `0037-*.md`; `docs/tickets/CLAUDE-KIT-002/{OVERVIEW,REQUIREMENTS,ARCHITECTURE}.md`.

Do not read `docs/tickets/CLAUDE-KIT-002/AUDIT.md`, `LOGBOOK.md` or any `delegations/` file other than this briefing.

## Constraints

- Read-only for the repository: probe in copies inside the temporary directory. Never run `maestro setup` or `config sync` on the repository itself. No global install. Never read `.env` or print a secret.
- Outward actions allowed: none.
- Temporary files: only in the directory printed by `maestro task tmp new --branch feat/CLAUDE-KIT-002` (its last line); never `mktemp -d`.
- Evidence for your verdicts goes in your answer, never only in `/tmp`.

## Verification

```bash
npm run test:tdd -- tests/config-sync.test.ts tests/config-context.test.ts tests/hooks-context-session.test.ts
npm run verify
maestro ticket check --ticket CLAUDE-KIT-002
node dist/cli.js context
```

## Expected output

The table of the 9 criteria, one verdict each with evidence, then `VERDICT: APPROVED | CHANGES_REQUIRED | ESCALATE_TO_HUMAN`. `FAIL` only for an unmet contract item or a reproduced critical finding; `WARN` is a suggestion that blocks nothing. `APPROVED` with no `FAIL`; `CHANGES_REQUIRED` only with a `FAIL`, listing the items.
