## Role

executor

## Task

Run the end-to-end verification of the ticket with the built binary and write the evidence to `docs/tickets/CLAUDE-KIT-002/EVIDENCE.md` (en_US). This is a command line tool with no deployed environment and no logs, so the three layers are: response (standard output and standard error), exit code, and persistence (the bytes of the files before and after).

Cover, each against the contract of its ADR: `config sync` (fill, keep a filled value, second run, each refusal, a non-UTF-8 config), `context` (each drift kind, no drift, no config), the `session-start` hook as installed by a real `setup` (the maestro agent with drift, another agent, no drift, no binary), and the reading commands on a Latin-1 config with a custom docs root.

## Acceptance criteria

- `EVIDENCE.md` gives, for each case: the commands, the output, the exit code, the file comparison, the ADR sentence or row it is compared with, and the result.
- It states the commit and the version that were run, and what was not exercised.
- A case that does not match its contract is reported as a failure, not fixed.

## Context

`docs/adr/0035-*.md`, `0036-*.md`, `0037-*.md`; `docs/tickets/CLAUDE-KIT-002/OVERVIEW.md`; `tests/{config-sync,config-context,hooks-context-session}.test.ts`.

## Constraints

- Write only `docs/tickets/CLAUDE-KIT-002/EVIDENCE.md`. Change no code.
- Run everything in projects created inside the temporary directory. Never run `maestro setup` or `config sync` on the repository itself. No global install. No new Claude session. Never read `.env` or print a secret, and keep e-mail addresses out of the evidence.
- Do not commit. Do not edit `INDEX.md`, `AUDIT.md`, `LOGBOOK.md`, `PROGRESS.yaml`, `delegations/`.
- Outward actions allowed: none.
- Temporary files: only in the directory printed by `maestro task tmp new --branch feat/CLAUDE-KIT-002` (its last line); never `mktemp -d`.
- `EVIDENCE.md` must not cite a file under `/tmp` as evidence: put the content in the page.

## Verification

```bash
npm run build
node dist/cli.js context
```

## Expected output

The path of the page, the count of cases by result, any mismatch and what was not exercised.
