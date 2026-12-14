## Role

executor

## Task

Fix one reproduced defect of `maestro config sync`, test first (RED seen failing, then minimal GREEN).

With `tsconfig.json` present, this config is written with exit 0 and four untouched values changed:

```yaml
# ids
project:
  prog_lang: ""
  framework: 9007199254740993
channel_id: 1234567890123456789 # chat
ratio: 0.12345678901234567890
at: !!timestamp 2001-01-01T10:00:00.123456Z
```

ADR 0035: `config sync` never changes a filled value. Required: no scalar outside the written keys may change its text in the file; keep the source text, or refuse to write with one line and exit 1. The guard compares parsed JavaScript values (`onlyChanges`, `src/config/sync.ts`), which lose the same precision on both sides: compare what the file says, not what JavaScript reads. Cover the general case (large integers, long decimals, timestamps, `007`, `+5`, hex, exponent forms, in maps and lists, quoted and block strings), and do not refuse an ordinary config such as this repository's.

State in ADR 0035 what a write does change (line endings, layout) as it behaves. Contracts and consequences only; no Decision sentence or status.

## Acceptance criteria

- A test with the config above failed before and passes now; no untouched scalar changes its text on a successful write.
- `npm run verify` exits 0, with a new patch version (`package.json`, `package-lock.json`, `.version-checksum.json`).

## Context

`src/config/{sync,yaml,write}.ts`, `tests/config-sync.test.ts`, `docs/adr/0035-*.md`.

## Constraints

- Scope: those files and the version files. Record anything else in your result.
- Real files or complete canonical fixtures; no mocks. Never run `maestro setup` or `config sync` on the repository itself.
- Do not commit. Do not edit `INDEX.md`, `AUDIT.md`, `LOGBOOK.md`, `PROGRESS.yaml`, `delegations/`.
- Never read `.env` or print a secret.
- Outward actions allowed: none.
- Temporary files: only in the directory printed by `maestro task tmp new --branch feat/CLAUDE-KIT-002` (its last line); never `mktemp -d`.
- Truth stays in the repository; `/tmp` holds only what may be lost.

## Verification

```bash
npm run test:tdd -- tests/config-sync.test.ts
npm run verify
```

## Expected output

The files changed, RED and GREEN, the `verify` summary, deviations and anything out of scope.
