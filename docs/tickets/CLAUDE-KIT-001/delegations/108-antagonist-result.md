# 108 - antagonist result: re-check of C-1 and C-13 of 106 on the current `docs migrate`

Read only, sonnet, 2.1.109, experiments in throwaway repos. `npx vitest run tests/docs-migrate.test.ts`: 29 passed. **Verdict: CHANGES_REQUIRED (0 FAIL, 2 WARN: criteria 4 and 9).**

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | C-1, interruption in M6 resumes to the same tree | PASS | Manual `git mv` only, `AGENTS.md` rewritten and staged, mixed staged and unstaged rewrites: `OK M1 resuming`, same status, same md5 and same `git diff --cached` as an uninterrupted run. A real read-only `README.md`: `FAIL M6 ... is not writable; nothing was changed`, finishes after `chmod`. Only hand-made partial rewrites are refused. |
| 2 | C-1, interruption in M7 | PASS | Skeleton files removed, unstaged, `docs/agents` deleted, all untracked: resumes, same tree. |
| 3 | C-1, interruption in M8 | PASS | Empty loose folder: `FAIL M8 still loose`, rerun after `rmdir` ends the same. A loose folder with an untracked file is refused up front by M1. |
| 4 | Unrelated changes refused with `FAIL M1` | WARN | Untracked file, untracked `docs/adr/new.md`, staged rename of an ADR, unrelated staged or unstaged `.md` edit: all refused, tree unchanged. Gap: an unstaged edit to a non-markdown file inside a moved folder (`docs/T-1/data.png` + `USEREDIT`) or to a skeleton file (`docs/tickets/_template/ARCHITECTURE.md`) is accepted on resume and left unstaged. Nothing is lost. Cause: `earlierRun` allows `c.unstaged === "M"` and compares only the index blob with HEAD for non-markdown files. |
| 5 | C-13, second run is a no-op | PASS | Old-path lines added to `docs/adr/0001-x.md` and `README.md` after migrating: `migrate` and `--dry-run` print `OK M2 already in the new layout`, snapshot unchanged. Fully migrated uncommitted tree: `OK M6 no path to rewrite`. |
| 6 | C-13, a moving run still rewrites cited paths | PASS | `DRY OK M6 would rewrite 1 path in docs/adr/0001-x.md`, 5 files in total; real run rewrites README and AGENTS. |
| 7 | Tests cover each interruption point | PASS | M6 (staged and unstaged), M7, M8, read-only, staged add, staged deletion, unrelated `.md` edit, C-13. Not covered: the criterion 4 gap, and an unrelated untracked file or staged rename in a resumed tree. |
| 8 | Read-only file or docs root fails up front | PASS | `docs/` mode 555 and a read-only `LOGBOOK.md`: `FAIL M4` / `FAIL M6`, nothing changed, dry-run included. |
| 9 | ADR 0028 matches the behavior | WARN | Idempotency, M1 resume and staging match. Line 218 says M8 confirms "no link of the moved files broken", but M8 only checks loose folders (broken links are a WARN in M6). Line 206 "anything else is refused" is false for the criterion 4 gap. |

Earlier WARN of 106 (staged add inside a moving folder accepted): not reproducible, counted closed. Before the move it is refused (`a staged add the plan does not list`); after the move an add is accepted only if its content equals the HEAD blob or the tool's rewrite of it.

Items to change:
1. `src/docs/migrate.ts` `earlierRun`: refuse an unstaged change on a non-markdown moved file or a skeleton file unless the working-tree bytes equal HEAD (or the skeleton text). Test for it.
2. Tests for an unrelated untracked file and an unrelated staged rename in a resumed tree.
3. ADR 0028 line 218 (M8 checks loose folders only) and the "anything else is refused" wording after item 1.

VERDICT: CHANGES_REQUIRED
