# Step 117 — executor result, checked by the maestro

Executor: sonnet, native subagent. Alternative A: no antagonist.

## Delivered

- New `docs/workflow/operating-guide.md`: install, empty project, existing
  project, working with maestro, "How the Maestro delegates", commands, limits.
- Links and stale wording fixed in `README.md` and `docs/workflow/`.
- Phase 1 search: 47 hit lines, all justified, nothing changed.

## Reported as not run

Clone from GitHub, `npm link`, `claude --agent maestro`,
`/setup-matt-pocock-skills`, `gh pr create` and `ready`, Sentinel scheduling;
`setup` only with piped approval.

## Maestro check (2026-12-12)

- Replayed in temporary repositories with a temporary HOME: both walkthroughs,
  setup to `task close`; `ticket check` 15 OK in each.
- `doctor`: exit 1 without `skills` on PATH, exit 0 with one warning with it.
- `npm run verify` exit 0 (202 files, 2102 tests); `ticket check` here 15 OK.
- Not repeated: the Phase 1 search and the install commands.
- Fixed here, outside the executor's scope: `docs/README.md` (comma, guide link).

## Gaps found

FIND-INT-084, 085, 086.
