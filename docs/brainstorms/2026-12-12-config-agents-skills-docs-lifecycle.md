---
author: bcalmon
participants: [bcalmon, maestro]
date: 2026-12-12
ticket: CLAUDE-KIT-001
status: raw
---

# Brainstorm — a living config, one source for agents, guided skills, and a docs life cycle

Raw exploration; nothing here is a decision. The decisions are in
`docs/discussions/2026-12-12-design-rounds-config-agents-skills-docs.md` and
the proposal is `docs/rfcs/config-agents-skills-docs-lifecycle.md`.

## What triggered it

The human asked where the ticket stands, which binary is installed, and for the
roadmap to the end. Then, reading the answers, the human listed what felt
missing. In the human's words, in order of appearance:

1. Only Claude Code is supported on purpose, but `.agents/` and `AGENTS.md`
   stay, so what works, what cannot work and what may work out of the box in
   Codex, Hermes and the like was asked for, as tables. The maestro is a CLI
   and is forced through rules, so it should work anywhere.
2. The Matt Pocock skills are the base engine; users must be able to add their
   own, extend them and override one (the human said "via proxy"). More than
   using the skills, the maestro should guide the user to the best skill for
   what is being asked, and the next ones, depending on the project stage; and
   it should decide which tools, skills and sources the executor and the
   antagonist may, must or must not use, trusting less the static training.
3. Everything must be as deterministic as possible and every configuration
   decision must live in `.maestro/config.yaml`, kept up to date by the
   maestro and read by hooks. Today distro, cpu and gpu never change.
4. Agent definitions exist in several places (`resources/`, `.maestro/`,
   `.claude/`, `.agents/`); only `resources/` has a description; it is not
   clear what to edit or where the truth is. The subagents have no declared
   tools, skills or limits. Wanted: a basic recommended profile, open to
   extension.
5. The wiki kinds `prds/`, `rfcs/`, `brainstorms/`, `discussions/` and
   `issues/` stay empty; nothing in the flow produces them.
6. A project installed with no or poor documentation should get a current
   snapshot of what exists, consolidated from code, external documents, old
   documents and grilling, with no legacy or inaccurate text.
7. A closing ticket must be consolidated into the project documentation, not
   copied: what enters, what leaves, what changes, what is still to come.
   Tickets are kept by default and deleted only if the config says so.
8. In a team, the config should identify the user (an alias, the git user when
   there is one) and every document records it; the ticket folder carries the
   alias (`bcalmon-CLAUDE-KIT-001/`) so it is clear who works on what.

## Ideas that came up and where they went

- Layered resolution (factory, project, local): kept, see the RFC.
- `system` facts local and ignored by git: kept; the config is shared.
- A catalog of skills with stages and next skills, and `maestro skills next`:
  kept.
- A per-role ceiling of tools and skills, with the per-task choice recorded in
  the plan: kept. Per-call narrowing is not guaranteed by Claude Code, which
  fixes the tools in the definition; agent variants stay as a future option.
- A hook that writes the config on its own: dropped; a hook only reads.
- A keyword hook that suggests skills from the prompt: dropped as noisy.
- A second target adapter or a `generic` target now: dropped; the human wants
  Claude Code only, with the door left open and no effort spent here.
- Two features (onboarding and ticket close): merged into one,
  `maestro docs reconcile`, with two triggers.

## Open

- Whether this repository's own ticket is renamed to carry the alias. The
  maestro recommends not renaming it.
- How much to backfill for the nine phases already done. Only the design
  discussions of ADRs 0026 to 0028 were proposed.
