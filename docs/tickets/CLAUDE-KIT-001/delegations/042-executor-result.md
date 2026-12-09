Executor 042 report (summary of the returned text; about 57k tokens).

- Files: new `tests/global-setup.ts` and `tests/run-tmpdir.test.ts`; `vitest.config.ts`; FIND-INT-030 moved to `docs/findings/archived/`.
- All criteria pass. Tests: 505 in 159 files to 510 in 160.
- Check directory after `TMPDIR=<empty> npm run test:tdd`: held only `node-compile-cache`, created by npm itself; empty with `NODE_DISABLE_COMPILE_CACHE=1`.
- Caveat: teardown removes Vitest's own directory through the internal `_tmpDir`; setup throws if an upgrade drops it.
- Out of scope: `tests/bridge-real.test.ts` still builds a real `.venv-crg` (now removed with the run); leftovers of earlier runs stay in `/tmp`.
