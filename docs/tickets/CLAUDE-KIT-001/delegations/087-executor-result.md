# Result 087 — executor (sonnet): FIND-INT-065, temporary root and deterministic cleanup

Report of the subagent, shortened. `npm run verify`: exit 0, 182 files, 1667 tests (maestro re-ran it). Version 2.1.91. 20 tests in `tests/task-tmp.test.ts` and 2 new F6 tests in `tests/task-close.test.ts`, red before the code.

- `src/task/tmp.ts`: root `<os.tmpdir()>/maestro-<uid>/<8 hex of sha1 of the primary repository realpath>`, mode 0700, marker `.maestro-tmp-root`; `tmp new` prints the path last; `tmp clean` removes each entry with Node `fs.rmSync(recursive: true, force: false)`, a symlink as a link; refuses a root or parent that is a symlink or not owned by the uid, a missing or foreign marker, a bad label, a non-git directory, and `--path` that is the root's parent, `/`, home or outside the root; a missing root is `OK nothing to clean`. `task close` has a last step F6 that undoes nothing on failure.
- Texts: `delegate` skill, `resources/templates/delegations/briefing.md`, `behavior.md`, one rules bullet, ADR 0025, `task-life-cycle.md`, `REQUIREMENTS.md` R7, `enforcement-matrix.md`. FIND-INT-065 marked `fixed pending review`.
- Notes: `tmp clean --path <root>` clears the contents and keeps the root and the marker (not specified in the brief); no test ran a shell `rm -rf`.
