## Role

executor

## Task

Implement ADRs 0035, 0036 and 0037 of ticket CLAUDE-KIT-002, test first. For each behaviour: write the RED test and run it to see it fail for the right reason, write the minimal GREEN, run it again. Read and follow `.claude/skills/tdd/SKILL.md`.

Order: detection and `maestro config sync`; `maestro context`; the `session-start` hook; then the version bump and `npm run verify`.

Test seams (agreed): the CLI command through its function in `src/` and the built binary, with real temporary folders; the hook through its translated script run with a real event on standard input.

The points below came out of a review of the analysis. Treat them as part of the work, with a test for each behaviour:

1. `config sync` must not crash with a stack trace on: a file of comments and `~`; `project: *alias`; an anchored value (`prog_lang: &e ""` with `framework: *e`, which must not change `framework`). Writing nothing and exiting 1 with a one-line message is acceptable for these.
2. ADR 0036: state and implement what is printed when `project` is a list or has no value, and that `project: {}` is a block with four empty keys.
3. State which lock file name is printed when two of one manager exist.
4. The hook handles a recorded `MAESTRO_BIN_maestro` that no longer exists or is a `.js` file as `resources/hooks/record-fresh-session.md` does.
5. `tests/mcp-surface.test.ts` and `tests/setup-surface.test.ts` pin the list of commands; `tests/hooks-corpus.test.ts` counts the hooks.
6. A test asserts the `set ...` lines of a successful sync.

Then update the contracts of ADRs 0035 to 0037 where the code states more than they do (for example the quoted form `package_manager: "npm"` that the `yaml` library writes, and the items above). Change contracts and consequences only, never a Decision sentence or a status. If a Decision turns out wrong, stop and report it.

Also set the status of `docs/findings/internal/FIND-INT-070-config-yaml-is-static.md` to say what this ticket fixes and what stays open (`system`, `config show`, `doctor` on drift), and correct its statement that this repository's config has no `agents` or `workflow` block.

## Acceptance criteria

- AC-01 to AC-10 of `docs/tickets/CLAUDE-KIT-002/OVERVIEW.md`.
- Each behaviour has a RED output that failed for the right reason, then GREEN.
- The package patch version is bumped (`package.json`, `package-lock.json`, `.version-checksum.json`) and `npm run verify` exits 0.

## Context

- `docs/adr/0035-*.md`, `0036-*.md`, `0037-*.md`: the contracts.
- `docs/tickets/CLAUDE-KIT-002/{OVERVIEW,REQUIREMENTS,ARCHITECTURE,METHODOLOGY}.md`.
- `src/config/`, `src/cli.ts`, `src/hooks/claude-code.ts`, `resources/hooks/`, `scripts/check-version-checksum.mjs`, `how-to/local.md`.
- This worktree has no `node_modules`: run `npm ci` first. No global install.
- Documents and code comments in `en_US`. Match the style of the surrounding code.

## Constraints

- Scope: the paths listed under Scope in `OVERVIEW.md`. Record anything else in your result.
- Test data: real files (this repository's `.maestro/config.yaml`, `package.json`, lock file) or complete canonical fixtures matching the ADRs; no mocks.
- Never run `maestro setup` or `config sync` on the repository itself; use copies in the temporary directory.
- Do not commit. Do not edit `INDEX.md`, `AUDIT.md`, `LOGBOOK.md`, `PROGRESS.yaml`, `delegations/`.
- Never read `.env` or print a secret.
- Outward actions allowed: none.
- Temporary files: only in the directory printed by `maestro task tmp new --branch feat/CLAUDE-KIT-002` (its last line); never `mktemp -d` in commands you run yourself (tests may keep the pattern of the existing tests).
- Truth stays in the repository; `/tmp` holds only what may be lost.

## Verification

```bash
npm run test:tdd -- tests/config-sync.test.ts tests/config-context.test.ts tests/hooks-context-session.test.ts
npm run verify
maestro ticket check --ticket CLAUDE-KIT-002
```

Also build and run the built binary (`node dist/cli.js`) on a copy of this repository's `.maestro/config.yaml`, `package.json`, `package-lock.json` and `tsconfig.json`: `context`, `config sync`, `context` again, and the translated hook script with an event on standard input.

## Expected output

The files changed; per behaviour the RED failure and the GREEN run; the output of `npm run verify` (summary) and of the run on the copy; deviations and anything out of scope.
