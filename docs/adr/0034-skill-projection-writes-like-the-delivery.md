---
ticket: CLAUDE-FIX-001
mode: full
status: ACCEPTED
updated: 2026-12-13
---

# ADR 0034 — The skill projection writes only where the delivery may write

**Status:** ACCEPTED

Origin: the [discussion](../discussions/2026-12-13-antagonist-contract-and-skill-refresh.md)
and the audit of this ticket (result 004).

## Context

`projectSkills` (`src/skills/project.ts`) copies `.agents/skills/<name>` into
`.claude/skills/<name>`. It already keeps a copy that was edited or has no record,
but it does not look for links in the destination. Reproduced
on 2026-12-13: with `.claude` linking outside the project the skill is written
there, and a recorded destination that is itself a link is replaced by a folder.

## Options evaluated

| Option | Pros | Cons |
|---|---|---|
| The write rule of [ADR 0033](0033-setup-refreshes-unedited-templates.md) | One rule for every writer of skills | A linked folder stops being updated |
| Refuse every destination behind a link | Simpler to state | A `.claude` linked inside the project stops receiving new skills |
| Keep the projection and narrow the promise | No code | `setup` keeps writing outside the project |

## Decision

The skill projection writes only a copy that it may write: a folder separate from
its source that is either absent, with its real location inside the project, or
recorded in `projections`, unedited since, and with no symbolic link in its path or
inside it.

- A destination that is the source itself is not a copy: nothing is written or
  reported, and `projections` keeps no entry for it, so `doctor` has nothing to
  compare. This is the case of `.agents` linking to `.claude`.
- A copy it may not write is left byte for byte and keeps the entry it has in
  `projections`. Behind a symbolic link it is listed as skipped; otherwise an
  edited or unrecorded one is listed as kept, as today.

## Consequences / trade-offs

- **Gained:** the projection writes no skill outside the project and removes no
  link.
- **Paid:** someone who linked a skill folder on purpose gets no new text for it,
  only the report. A skill of any origin whose two paths are one folder loses its
  `projections` entry, which only served to tell a copy from an edit. The writer of the bundled
  `maestro-extension-creator` skill (`deliverLocalSkills`, `src/setup/run.ts`) is
  not the projection and still writes through a link.

## Validation criteria

Tests with real temporary folders: `.claude` linking outside the project receives
nothing from the projection; a recorded destination that is a link stays a link with its content after its
source changed; an edited copy and an unrecorded one that differ from their source
are unchanged and listed as kept; a
`.claude` linking to another folder inside the project receives an absent skill
and has none replaced. With `.agents` linking to `.claude`, two runs report
nothing and `projections` holds no entry for those folders.

## Contracts and payloads

`ProjectionResult` keeps its form; the folders left alone go in `skipped` or
`kept`.
