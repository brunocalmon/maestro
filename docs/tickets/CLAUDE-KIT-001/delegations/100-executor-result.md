# 100 - Executor result: ADR 0028 slice 2

Version 2.1.105. `npm run build` and `npm run verify` green: 192 files, 1874 tests. Nothing committed. This repository was not migrated (slice 4).

## What changed

- New `src/docs/migrate.ts`: `maestro docs migrate [--dry-run]`. M1 git tree and clean working tree (`git status --porcelain`, untracked counts); M2 old layout recognised (or `OK M2 already in the new layout`); M3 collisions; M4 `git mv` of ticket folders and `_template/`; M5 `git mv findings <docs.root>/findings`; M6 rewrite; M7 `docs init` (`createLayout`) for the missing kinds; M8 confirm nothing loose. `--dry-run` prefixes every line `DRY`, writes and moves nothing. Never commits.
- `src/docs/command.ts`: `migrate` subcommand and usage; unknown flag exits 2. `src/cli.ts`: help line. The surface tests list `docs` already (slice 1), so no list changed; the slice 1 message ("run `maestro docs migrate --dry-run`") now names a real command.
- Everything is validated and every rewrite is computed in memory from the tree before the first move. A failing `git mv` prints `FAIL M4|M5 ... moved so far: a -> b`, with the advice to rerun or `git restore --staged --worktree .`; a failing write prints what moved and what was rewritten.
- Rewrites: `*.md`, `*.yaml`, `*.yml` under the docs root, the root `docs/findings/` (moved with it), `AGENTS.md`, `CLAUDE.md`, `.maestro/` (not `.maestro/state/`), and the `docs.adr` folder when it lies outside the docs root. Never `node_modules`, `.git`, `dist`, symlinks.
  - (a) Relative Markdown links (`](t)` and `[x]: t`), recomputed from the old and new location of both ends, in every scanned file whose link or target moved. A link whose target does not exist is left and reported `WARN M6 <file>:<line> link to <t> does not resolve; left as it is`.
  - (b) Cited paths, whole segments: `<root>/<ticket>` (next char not `[\w-]` nor `.` plus a word char, so `docs/T-12/`, `docs/T-1.md` stay), `<root>/_template`, and `docs/findings/` (previous char not `[\w.\-/]`, so `myfindings/`, `src/findings/`, `docs/findings/` stay). Paths with a `./` or `../` prefix are left to the link logic.

## Tests

New `tests/docs-migrate.test.ts` (13), real git repos, no mocks: dry run changes nothing (snapshot of status and files); migration with renames only, HEAD unchanged, links and cited paths rewritten, non-matching strings and txt/node_modules untouched, WARN for an unresolvable link; second run idempotent; already migrated; refusals (dirty tree, existing destination, unknown folder, indexless ticket folder plus loose file, non git) each leave the tree identical; empty destination scaffold is not a collision; a real mid-way `git mv` failure (a read-only ticket directory) reports what moved; `docs.root`, `docs.adr` and `ticket.pattern` from the config; usage. Total 1874. No existing assertion touched.

## Decisions where the ADR was silent

- A ticket-pattern folder without INDEX.md is a refusal (FAIL, exit 1, nothing moved), as the ADR lists it under Refuses, not a WARN.
- A loose file at the root of the docs root other than `README.md` is refused like an unknown folder (the guard also refuses it).
- Offenders (unknown folder, loose file, indexless ticket folder) refuse only when there is something to move. With nothing to move they are `WARN M2` and the run is `OK M2 already in the new layout`, so a migrated tree with a stray folder stays exit 0 (the `ticket check` step is the place that judges it).
- The root scan uses tracked files (`git ls-files`), so empty folders and ignored files are not offenders; a root `docs/findings/` or ticket folder with no tracked file is not moved.
- A destination that exists is a collision (FAIL M3, names it) unless it holds no file at all (folders only, an `init` scaffold): those empty folders are removed, then the move runs. Same-content destinations are NOT merged or treated as done.
- A ticket-pattern match is a full match of the name (`^(?:pattern)$`).
- `docs.adr` is never moved; if it is inside the docs root its first segment is accepted as a kind.
- Rerun after an interruption: tickets already under `tickets/` still get the ticket rewrite rule, and `docs/findings/(internal|external|archived)/` is rewritten (narrow form) when `<docs.root>/findings` exists, so a partly done rewrite is finished by the next run; the broad `docs/findings/` rule runs only in the run that moves it. A rerun with nothing to move and nothing to rewrite prints only M1 and M2.
- Step ids M1 to M8 only; M7 lines are `D2`, `D3`, `D4` of `docs init` printed as `M7/D2` etc.

## Open points

- A colliding `tickets/_template/` (for example `setup` already delivered it on the old layout and it was committed) blocks the move of `docs/_template/` with FAIL M3; the human removes one of the two. Merging identical content was not done on purpose (no step deletes content).
- Slice 4: prose that describes the rewrite itself (ADR 0028 quotes `docs/findings/internal/FIND-...` becoming `docs/findings/internal/FIND-...`) will be rewritten too; review the diff of ADR 0028 after the dry run and decide.
- Plain-text relative paths (`../docs/T/`) outside Markdown links are not rewritten; links with `%` escapes are skipped. A `*.md` inside a link title or a code fence is treated like any other text.
- Not done, out of scope: folder guard, `ticket check` step S1, doctor FAIL.
