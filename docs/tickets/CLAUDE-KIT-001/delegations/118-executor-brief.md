# Step 118 — fix the install gaps (FIND-INT-084)

Work in `/home/bcalmon/Projects/maestro-wt-phase8c`, branch `feat/CLAUDE-KIT-001`.
Read `docs/findings/internal/FIND-INT-084-install-gaps-doctor-and-executable.md`.

## Task (tests first)

1. `maestro doctor` resolves `skills` the same way `setup` does
   (`resolveSkillsBin` in `src/skills/executor.ts`, the copy bundled with the
   package), so it passes with no `skills` on `PATH`. Keep the injected
   executor in tests. When the bundled copy is absent, say so.
2. After `npm run build`, `dist/cli.js` is executable (a build step in
   `package.json`, portable, no new dependency).
3. `doctor` strips ANSI codes from sub-doctor output.
4. Remove the two workarounds (second `skills` link, `chmod +x`) and the
   matching known limit from `docs/workflow/operating-guide.md` and any other
   document that states them.
5. Bump the version to 2.1.113 (`package.json`, lock file); the build records
   the checksum.

## Limits

Only these items. No commit, no push. No `setup` in this repository or in the
main checkout. No global install, no change under the real HOME. Temporary
files only in the directory printed by
`node dist/cli.js task tmp new --branch feat/CLAUDE-KIT-001`; do not run
`tmp clean`.

## Return

Files changed, tests added (red then green), exit codes of `npm run build` and
`npm run verify`, what was not run, anything found outside the scope.
