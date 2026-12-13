## Role

antagonist

## Task

Re-check two findings of an earlier review (106) against the current `maestro docs migrate`, which was changed afterwards (commits `0191180`, `3e2e208`). Read only; you write nothing to the repository. Every verdict must come from an experiment, not from a report.

- **C-1, resume after an interruption.** The earlier review found that a migration interrupted after `git mv` and before every file was written could only be resumed in the narrowest case. Interruptions inside M6 (a rewrite fails, for example a read-only file), M7 (skeleton files created, untracked) and M8 (a loose folder stays at the root of `docs/`) left a dirty tree, and the rerun refused with `FAIL M1 the working tree is not clean`, or left old links unresolved. Check that a rerun now finishes and gives the same tree as an uninterrupted run, for each of M6, M7 and M8, and that the refusal still holds for an unrelated unstaged edit, an unrelated untracked file and an unrelated staged rename.
- **C-13, a second run is a no-op.** The earlier review found that on an already migrated tree, a line that cites an old path (for example `Before, tickets lived in docs/T-1/ and findings/internal/x.md at the root.`) was rewritten again by a second `migrate`, in real and dry-run mode. Check that a second run on a migrated tree now changes nothing, and that a run that does move something still rewrites the cited paths.

Also report, without fixing: the earlier WARN that a staged add inside a moving folder is accepted as part of the earlier run, and whether the tests cover each interruption point.

## Acceptance criteria

| # | Criterion | Result |
|---|---|---|
| 1 | C-1: rerun after an interruption in M6 finishes with the same tree as an uninterrupted run | `PASS` · `WARN` · `FAIL` |
| 2 | C-1: the same for an interruption in M7 | `PASS` · `WARN` · `FAIL` |
| 3 | C-1: the same for an interruption in M8 | `PASS` · `WARN` · `FAIL` |
| 4 | C-1: an unrelated unstaged edit, untracked file or staged rename is still refused with `FAIL M1` | `PASS` · `WARN` · `FAIL` |
| 5 | C-13: a second run on a migrated tree changes nothing (real run and `--dry-run`) | `PASS` · `WARN` · `FAIL` |
| 6 | C-13: a run that moves folders still rewrites the cited paths | `PASS` · `WARN` · `FAIL` |
| 7 | Tests in `tests/docs-migrate.test.ts` cover each interruption point with concrete assertions | `PASS` · `WARN` · `FAIL` |
| 8 | Failure modes: read-only file or docs root fails up front, nothing changed | `PASS` · `WARN` · `FAIL` |
| 9 | ADR 0028 text (idempotency, M1, M2, staging) matches the behavior you observed | `PASS` · `WARN` · `FAIL` |

## Context

- Artifact: `src/docs/migrate.ts`, `src/docs/init.ts` (`skeletonFiles`), `tests/docs-migrate.test.ts`, `docs/adr/0028-docs-wiki-structure.md`. Use `node dist/cli.js` (already built, version 2.1.109); run `node dist/cli.js docs migrate --help` for the flags.
- Steps of the migration: M1 preflight (clean tree or resume), M2 plan, M4/M5 `git mv` of the ticket and finding folders, M6 path rewrites in markdown/yaml, M7 skeleton of the new layout, M8 check that nothing is loose at the root of `docs/`.
- Old layout seed to build in your temp dir: a git repo with `docs/T-1/INDEX.md` (a ticket), a `docs/T-2/` ticket, a `docs/_template/`, a root `findings/internal/x.md`, `docs/adr/0001-x.md`, a root `README.md` and `AGENTS.md` that cite `docs/T-1/INDEX.md`; commit it.

## Constraints

- Read only on the repository: do not edit, stage, commit, build or run `npm`. Do all experiments in throwaway git repos inside the directory printed by `maestro task tmp new --branch feat/CLAUDE-KIT-001` (its last line); never `mktemp -d`.
- Do not mention or read other agents' reports. Judge only from the artifact and your experiments.
- Outward actions allowed (push, PR, merge, deploy, shared data, tracker): none.
- Temporary files (clones, logs, probes): only in the directory printed by `maestro task tmp new --branch feat/CLAUDE-KIT-001`. The maestro cleans it after the result is recorded.
- Truth stays in the repository: your verdict is returned in text, with the commands and outputs that justify each line; do not rely on `/tmp` content surviving.

## Verification

```bash
cd /home/bcalmon/Projects/maestro-wt-phase8c
node dist/cli.js docs migrate --help
npx vitest run tests/docs-migrate.test.ts 2>&1 | tail -30
git status --short   # must be empty before and after your work
```

## Expected output

One verdict per criterion (PASS, WARN or FAIL), each with the command you ran and the observed output (shortened). Then the table of the 9 criteria and the final line `VERDICT: APPROVED | CHANGES_REQUIRED | ESCALATE_TO_HUMAN`. APPROVED only with 9 PASS; otherwise CHANGES_REQUIRED with the list of items. Add a short section for the WARN about the staged add inside a moving folder.
