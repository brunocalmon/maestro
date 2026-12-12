# 109 - executor result: resume gap, `docs new`, `docs status`, ADR 0028

Sonnet. Not committed by the executor, no version bump.

| Change | What | Red run | Green |
|---|---|---|---|
| 1, resume gap (`src/docs/migrate.ts`, `init.ts`) | A changed moved non-markdown file or skeleton file is refused with `FAIL M1`; `init.ts` gained `skeletonContents` | 4 failed, 31 passed; a later extra test 1 failed | passes |
| 2, `docs new`, `docs status` (`src/docs/record.ts`, `command.ts`, `tests/docs-record.test.ts`) | Steps N1-N5 and S1-S2 | suite failed to load (module missing) | passes |
| 3, ADR 0028 | Producers table (Q72), contracts of the two commands, M8 and M1 sentences fixed, origin cited; still `PROPOSED` | n/a | n/a |

Decisions of the executor where the briefing was silent: an unknown kind or a bad slug exits 2; `--ticket` takes one folder name under `tickets/` except `_template`; the title comes from the slug; the local date; `status` counts `*.md` except `README.md`, ticket folders for `tickets`, the three subfolders for `findings`; a missing kind shows empty, exit 0. Stricter than asked: an edited untracked skeleton file, a skeleton or markdown file whose index differs, and a mode-only change on a moved non-markdown file are refused.

Left: `src/cli.ts` help still says `docs <init|migrate>`; `docs/workflow/ticket-commands.md` lacks `docs new|status`; a resumed `migrate` prints a misleading `WARN M6` for links already rewritten (existing); a mode-only change on a moved markdown file is still accepted.

Re-run by the maestro: `npx tsc` ok; `npx vitest run` 1955 passed, 5 failed of 1960 (`tests/budget.test.ts`, `tests/cycle-timings.test.ts`: no `phase1a-timings.json` in this worktree until `npm run verify` runs, at step 112).
