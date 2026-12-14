## Role

executor

## Task

Fix three reproduced defects of the implementation of CLAUDE-KIT-002, test first (RED seen failing for the right reason, then minimal GREEN).

1. `config sync` must never drop a comment. Input, with `tsconfig.json` present: `x: &e ""` / `project:` / `  prog_lang: *e # keep me`. Today it exits 0 and `# keep me` is gone; a comment on the line before `*e` too. Keep the comments, or refuse with one line and exit 1 (`src/config/sync.ts`).
2. A self-referencing value (`project:` / `  prog_lang: &a [*a]`) must give no stack trace: `context` exits 0 (ADR 0036), `config sync` prints one line (`src/config/context.ts`, `sync.ts`).
3. A failed save must leave the file as it was: write a temporary file next to the resolved target and rename it over (a symlink must still be followed, and the file mode kept); remove the temporary file on failure. Reproduction: `bash -c "trap '' XFSZ; ulimit -f 1; node dist/cli.js config sync 2>&1" | cat` on a config of more than 1024 bytes.

Also: a `false` value of a `project` key is filled and must be kept (add the test); the refusal of `prog_lang: !!null ""` must not speak of an anchor when there is none. Update the contracts of ADR 0035 and 0036 to match (contracts and consequences only; no Decision sentence or status).

## Acceptance criteria

- Each of the three items has a test that failed before and passes now.
- `npm run verify` exits 0, with a new patch version (`package.json`, `package-lock.json`, `.version-checksum.json`).

## Context

- `src/config/{sync,context,detect,yaml,write}.ts`, `tests/config-sync.test.ts`, `tests/config-context.test.ts`.
- `docs/adr/0035-*.md`, `0036-*.md`.

## Constraints

- Scope: the files above and the version files. Record anything else in your result.
- Test data: real files or complete canonical fixtures; no mocks. Never run `maestro setup` or `config sync` on the repository itself.
- Do not commit. Do not edit `INDEX.md`, `AUDIT.md`, `LOGBOOK.md`, `PROGRESS.yaml`, `delegations/`.
- Never read `.env` or print a secret.
- Outward actions allowed: none.
- Temporary files: only in the directory printed by `maestro task tmp new --branch feat/CLAUDE-KIT-002` (its last line); never `mktemp -d`.
- Truth stays in the repository; `/tmp` holds only what may be lost.

## Verification

```bash
npm run test:tdd -- tests/config-sync.test.ts tests/config-context.test.ts
npm run verify
```

## Expected output

The files changed, RED and GREEN per item, the `verify` summary, deviations and anything out of scope.
