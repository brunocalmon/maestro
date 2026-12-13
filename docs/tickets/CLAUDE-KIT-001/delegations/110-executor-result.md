# 110 - executor result: `Records:`, `ticket check` WARNs, `stop-logbook`, skill text

Sonnet. Not committed by the executor, no version bump.

- `Records:` parser in `src/ticket/records.ts`, template updated. `ticket check`: L2 (last entry without it), L3 (listed path missing), K1 (ADR without origin), K2 (accepted RFC cited by no ADR), K3 (new task without PRD), all WARN. `INDEX.md` template has `type:`.
- `stop-logbook` blocks once when this branch recorded work and the last entry lacks a valid line.
- Skill text in `ticket-init`, `ticket-analyze`, `delegate`; `grilling` untouched. `src/cli.ts` help, `ticket-commands.md`, ADR 0028 "Enforced vs only stated".
- Red run: 43 failed, 74 passed (117); one more cycle for a path followed by a period.
- Existing tests changed: front matter now includes `type:` (`setup-delivers-templates`, `ticket-init`), step list and counts (`ticket-check`), fixtures with a `Records:` line (`ticket-fixtures`, `ticket-progress`).
- Decisions where the briefing was silent: an entry is a `## YYYY-MM-DD` section, "last" is last in the file; no dated entry means no WARN and no block; trailing prose after the paths makes the line invalid.
- Left: K1 warns for ADRs 0010 to 0027 (18 lines, true by the rule, needs a human decision); `.claude/` and `.maestro/` keep the old hook and skill text until `setup` runs again; the rules block in `src/extensions/router.ts` could mention `Records:`.

Re-run by the maestro: `npx tsc` ok; `npx vitest run` 1998 passed, 5 failed of 2003 (the timing tests of step 109); `ticket check` 18 `WARN K1`.
