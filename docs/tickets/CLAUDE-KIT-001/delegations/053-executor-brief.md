## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase6`.

## Task

Remove the code that converts or specially recognises installs made by older versions of `maestro`. The owner wants no old compatibility at all.

1. Inline legacy hook entries: `isLegacyEntry` (`src/hooks/identity.ts`), `hasLegacyEntries` and the migration count (`src/setup/write.ts`, `src/setup/run.ts`), `legacyHookEntries` (`src/setup/layout.ts`, `src/doctor/maestro.ts`), with their tests and helpers.
2. Moving extension blocks between instruction files (`src/extensions/migrate.ts`, used by `src/extensions/instructions.ts`). First establish which of its behaviour serves only older installs and which serves current ones.
3. Install record fields that are optional only because older records lack them (`src/setup/record.ts`), and the code that handles their absence.

Search for other migrations of older installs and remove those that are clearly the same kind.

## Acceptance criteria

1. No code in `src/` exists only to read, convert or report a format that an older version wrote.
2. Behaviour a current install needs is unchanged. If a part of item 2 or 3 serves current behaviour, keep it and say why.
3. A settings file or install record in an old format never makes `setup` or `doctor` throw, and user entries in settings and instruction files are not deleted.
4. Tests of removed behaviour are removed; tests of kept behaviour stay. Criterion 3 has a test with real files in a temporary directory, no mocks.
5. Delivered texts and `docs/` outside the excluded folder no longer promise a removed migration. Accepted ADRs and history are not rewritten: report them.
6. New patch version; `npm run verify` exits 0.

## Context

`scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/`. The repository language is English (`en_US`).

## Constraints

Only this scope. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them. If a hook or a permission blocks an action, do not work around it: report it.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 20 lines: files changed, what was kept and why, each criterion pass or fail, test counts, choices the briefing did not settle, out-of-scope problems.
