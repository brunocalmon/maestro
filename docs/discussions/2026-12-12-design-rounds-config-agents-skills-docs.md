---
author: bcalmon
participants: [bcalmon, maestro]
date: 2026-12-12
ticket: CLAUDE-KIT-001
status: closed, outcome in the RFC
---

# Discussion — design rounds on config, agents, skills and the docs life cycle

Held with the human in this chat session, one round at a time, each question
with a recommended option. Source of the topics:
`docs/brainstorms/2026-12-12-config-agents-skills-docs-lifecycle.md`. The
outcome is proposed in `docs/rfcs/config-agents-skills-docs-lifecycle.md`.
The maestro's own checks of the code are cited in the RFC under Evidence.

## Round 1 — foundations

| Question | Positions | Outcome |
| --- | --- | --- |
| Where do agent definitions live and what is derived | factory plus project override; seeded copy with checksum refresh; everything in `config.yaml` | Factory in the package, project override only; `.claude/agents/*.md` generated |
| Where do `project` and `system` live | split; all in the shared config; all local | `project` in `config.yaml`; `system` in ignored local state |
| Contract for other IDEs | portable `generic` target; document and fail clearly; full adapter per tool | The human chose `generic` in the round, then narrowed it: Claude Code only, `generic` reserved, no effort now |
| Where this work goes | new ticket after Phase 9; new phase in this ticket; two tickets | New ticket after Phase 9; the cheap fix and the record flow before |

## Round 2 — skills and hooks

| Question | Outcome |
| --- | --- |
| How the maestro guides skills | A declared catalog and `maestro skills next`, computed from deterministic state |
| Per-task tools and skills of subagents | A ceiling per role in the config, enforced by the generated definition; the per-task choice recorded in the plan and briefing and checked against the ceiling |
| External sources | Trusted sources in the config; a cited source and consultation date required in the result |
| What hooks do with the config | The session-start hook reads and informs; only `setup` and `maestro config sync` write |

## Round 3 — skills sources, catalog, refresh, profiles

| Question | Outcome |
| --- | --- |
| Skill sources and override | `skills.sources` list, the project folder wins on a name clash, and an `extends:` skill as the proxy; this also fixes the installer abort on a name clash |
| Where the catalog lives | In `config.yaml`, with layered factory defaults |
| Generated agent files | Always regenerated, printing what a manual edit would lose |
| Factory profiles | A recommended set per role with a ceiling (`allowed`, `recommended`, `forbidden`) |

## Round 4 — the human's critique and additions

- The human found that the five wiki kinds are empty and that the flow does not
  produce them, and asked the maestro to prove otherwise. The maestro checked
  and confirmed it (FIND-INT-069). Outcome: fix it before ADR 0028 is
  accepted, as phase 8c of this ticket, with a WARN check and the existing
  end-of-turn hook as the guarantee.
- The ticket stays alive and holds its internal records; the human wants to
  lift the result of a ticket to the project level. Outcome: a close cycle
  with a consolidation step (not a copy) and a retention setting, `keep` by
  default.
- The same machinery serves a first install in a poorly documented project.
  Outcome: one feature, `maestro docs reconcile`, with two triggers.
- Alias: the config is shared, so the alias of each person is local state; the
  config may hold an optional roster. The ticket id becomes `<alias>-<id>` in
  folder, branch, worktree and PR. This repository's ticket is not renamed.
- The first consolidation (for this ticket) is done by process, with a
  disposition table and the antagonist, before the tool exists; the tool comes
  in ticket 2.
- This discussion is recorded before ticket 2 starts.

## Not decided

- Renaming this repository's ticket (recommended: no).
- Backfill beyond the design discussions of ADRs 0026 to 0028.
