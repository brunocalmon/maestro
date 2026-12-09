# 104 - executor result: fixes for the antagonist findings (record 103)

Branch `feat/claude-kit-phase8`, version 2.1.107. Nothing committed. `npm run verify`: 194 files, 1913 tests, green. No existing assertion was changed.

## Per finding

| Finding | What changed | Tests |
|---|---|---|
| C-1 | `src/docs/migrate.ts`: `earlierRun` accepts a tree whose only changes are staged A/D/R inside the migration's folders; M1 prints `resuming`; moves and rewrites finish, M7/M8 run too. Any other change still refuses. | `tests/docs-migrate.test.ts`: "C-1: a run interrupted after M4 is resumed ...", "C-1: a resumed tree with every move done still gets its rewrites; any other change still refuses" |
| C-2 | `src/docs/scan.ts` `oldLayoutFound`; `src/docs/init.ts` `oldLayoutBlock` gives `FAIL D1 ... run maestro docs migrate --dry-run`; `src/setup/run.ts` `docsLayoutNote` skips with a WARN and setup continues; `src/setup/templates.ts` skips the ticket template delivery in the old layout (it would collide with M3). Also fixed: a config note dropped by a reassignment of `configNotes` in setup. | `tests/docs-init.test.ts`: "C-2: in the old layout it refuses ...", "C-2: findings tracked at the repository root also mean the old layout"; `tests/setup-delivers-templates.test.ts`: "C-2: in the old layout setup skips the docs skeleton with a WARN ..." (reuses the existing `blank()` helper, which uses mkdtempSync) |
| C-3 | ADR 0028 restored from before the migration, keeping only the two relinks to `../tickets/CLAUDE-KIT-001/`; Trade-offs bullet states the known limit. | none (prose) |
| C-4 | `computeRewrites` is single pass: a link span that resolves is claimed and no text rule reads it again; spans applied in position order. docs/README.md links are correct. | "C-4: a rewritten relative link is never rewritten again by a text rule" |
| C-5 | Root `README.md` added to the rewrite roots; README.md lines 17 and 24 fixed. Link check over the tree: 5 broken now against 1 before 64c8c2e~1; the 4 extra are not real breaks (a `](t)` inside inline code in 100-executor-result.md, three template placeholders in `docs/tickets/_template`); the 1 old one is the spec.md code sample `visuals/file.svg`. | "C-5: the README.md at the repository root is rewritten too" |
| C-6 | M8 computed in both modes, excluding folders leaving by the plan; printed as DRY ("would still be loose") in dry-run. | "C-6: the dry run computes M8 ..." |
| C-7 | No code change. Split (WARN for drift, FAIL only for the old layout) stated in ADR 0028 and `docs/workflow/ticket-commands.md`. | none |
| C-8 | `<docs.root>/findings/{internal,external,archived}/` replaces `findings/` in `src/extensions/router.ts`, `resources/agents/maestro/behavior.md`, `resources/templates/delegations/briefing.md` (and its copy in `docs/tickets/_template`), `resources/skills/ticket-verify/SKILL.md`, `resources/skills/delegate/SKILL.md`, `resources/hooks/skills-project.md`, `resources/hooks/skills-project-session.md`. | `tests/docs-layout-check.test.ts`: "C-8: shipped text never names a root findings/" (7 files) |
| C-9 | spec.md line 573 and `01-mini-world.svg`, `03-wiki.svg` draw `docs/tickets/<ticket-id>/`. | none |
| C-10 | `docs/workflow/ticket-commands.md` `docs init` row reworded. | none |
| C-11 | `WARN M6 N links were not examined` for scheme and `%` links. | "C-11: links skipped ... counted in a WARN" |
| C-12 | `createLayout` checks the nearest existing ancestor is writable (`FAIL D2 ... nothing was created`); on a failure halfway it lists what was already created. | "C-12: a read-only docs root fails up front ...", "C-12: a failure halfway lists what was already created" |

## Other records the migration rewrote (reported, not edited)

Lines that read as old-layout prose or history but were rewritten to the new paths:
- `docs/findings/internal/FIND-INT-062-...md`, Evidence: says `docs/findings/` sits at the repository root, outside `docs/`, and that the root holds loose folders including `CLAUDE-KIT-001/`.
- `docs/tickets/CLAUDE-KIT-001/QUESTIONS.md`: "Alternative: B, `docs/findings/` stays at the repository root."
- `docs/tickets/CLAUDE-KIT-001/FINDINGS.md`, FIND-INT-062 row: same description of `docs/findings/` outside `docs/`.
- `docs/tickets/CLAUDE-KIT-001/delegations/009-executor-result.md`, `021-executor-result.md`, `010-executor-brief.md`: describe paths as they were then (for example "names the old internal/ path").
- `docs/tickets/CLAUDE-KIT-001/LOGBOOK.md` Phase 8 entries and `delegations/100`/`101`: describe the old `docs/findings/` and `docs/<ticket>/` shapes.
- `AUDIT.md`: "outside `docs/tickets/CLAUDE-KIT-001/` and `docs/findings/`".
