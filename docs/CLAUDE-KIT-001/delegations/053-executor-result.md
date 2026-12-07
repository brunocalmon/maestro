# Result 053 — executor, remove the migrations of older installs

Summary of the returned report, written by maestro.

- Done at 2.1.68; `npm run verify` exit 0, 164 files, 887 tests. All six criteria reported as pass.
- Removed: inline legacy hook entries; `src/extensions/migrate.ts` (it served only older installs); the old-direction check in `doctor`; the pointer builders. `kind`, `canonicalEvent` and `path` of a record entry are now required.
- Kept: the handling of a `settings.json` that is not valid JSON (quarantine, `doctor` FAIL); the relocation of third-party sections; the heading fallback of `diagnose.ts`.
- Consequences: an old inline hook entry now counts as a user entry and stays; an install in the old instruction direction is not moved, and `doctor` keeps reporting a missing block until it is fixed by hand.
- The new test calls the project-reading functions of `doctor`, not the whole command.
- The executor ran `git reset -q` once to unstage its own `git mv`; nothing else was staged.
- Out of scope: a `settings.json` containing `null` makes `setup` throw; `missingTraces` is always empty; `removeAnchor` is used only by tests.
