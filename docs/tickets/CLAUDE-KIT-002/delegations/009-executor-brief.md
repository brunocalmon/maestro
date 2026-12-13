## Role

executor

## Task

Fix one reproduced defect, test first (RED seen failing, then minimal GREEN).

With `tsconfig.json` present and a `.maestro/config.yaml` saved as Latin-1 (bytes `0xE7 0xE3` in a comment, `0xE9` in the value of `framework`, `prog_lang` empty), `maestro config sync` exits 0, reports `1 value(s) written`, and every one of those bytes is replaced by U+FFFD. The guards in `src/config/sync.ts` compare text that was already decoded, so they cannot see it.

Required: a config whose bytes are not valid UTF-8 is not written; one line that says it was not read and why, exit 1. `isUtf8` of `node:buffer` is available. Prefer the shared read of the config (`src/config/yaml.ts`), so that no writer of this file (`config sync`, `setup` and `doctor` backfill) can corrupt it and `context` handles it as it handles any config it cannot read. State the contract in ADR 0035, and in ADR 0036 if the output of `context` changes: contracts and consequences only, no Decision sentence or status.

In the same edit of ADR 0035, add to what a write does change: a comment below an empty key can move onto the line of the written value. Check the behaviour before you write the sentence.

## Acceptance criteria

- A test that compares the bytes of a non-UTF-8 config before and after failed before and passes now; `config sync` prints one line and exits 1.
- No writer of the config changes a byte of a non-UTF-8 file.
- A UTF-8 config with accented text, with or without a BOM, behaves as before.
- `npm run verify` exits 0, with a new patch version (`package.json`, `package-lock.json`, `.version-checksum.json`).

## Context

`src/config/{sync,yaml,write,context,command}.ts`, `tests/config-sync.test.ts`, `tests/config-context.test.ts`, `tests/config-fixtures.ts`, `docs/adr/0035-*.md`, `docs/adr/0036-*.md`.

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
