---
author: bcalmon
participants: [bcalmon, maestro]
date: 2026-12-13
ticket:
status: raw
---

# Brainstorm — the two READMEs, and brainstorm versus discussion

Raw exploration; nothing here is a decision. It records what the human
observed after the merge of CLAUDE-KIT-001 (PRs 13 and 14) and what the maestro
checked in the repository to test those observations.

## What triggered it

While reviewing the repository after the merge, the human noted, in order:

1. The root `README.md` and `docs/README.md` are poor.
2. A new user would expect the root `README.md` to give the project overview,
   how to install it, how to use it, the stack, and a link to the internal
   documentation.
3. The inner `docs/README.md` should be a full overview of the directories:
   what is found in each section. It should not be limited to architecture and
   similar topics. A new user will want to see how the flow works.
4. All of this is still badly documented, and it is not known whether the
   cause is a defect in the templates and guardrails or only a by-product of
   the current migration.
5. The difference between `brainstorms/` and `discussions/` is unclear, and the
   ambiguity should be removed by an explicit explanation.

## What was checked

All of it read from the repository on 2026-12-13; nothing was changed.

- **Root `README.md`.** It describes the three agents, the package and binary
  names, a status note ("in transition to the Claude-only kit"), a list of
  links and a "private status" note. It has no install steps, no usage example
  and no stack. The link to the operating guide is the only path to how the
  workflow runs.
- **`docs/README.md`.** A four-row table (ticket Wiki, `workflow/`, `adr/`,
  `agents/`). It names none of `findings/`, `rfcs/`, `prds/`, `brainstorms/`,
  `discussions/` or `issues/`, which `docs/` does contain. Its first row is
  labelled `CLAUDE-KIT-001/` while the path is `tickets/CLAUDE-KIT-001/`, and it
  says nothing of the flow of a ticket.
- **Where the READMEs come from.** `maestro docs init` writes a three-line
  `README.md` for each kind and for the docs root, only when the file is
  absent (`src/docs/init.ts`: `READMES`, `INDEX_README`). The three lines
  are "what it is, who writes it, its format". No template is shipped for a
  project root `README.md`, and the docs-root stub does not describe the flow.
  Both current READMEs are hand-written, and the history of the two files shows
  they were edited around the layout migration, not generated.
- **Brainstorm versus discussion.** ADR 0028 defines them, but the folder
  READMEs say it in one line each, and both are "from a conversation".
  - Brainstorm: written at the end of a grilling or exploration session; free
    text; it records ideas and carries no decision.
  - Discussion: written from a conversation that reached a decision which does
    not become an ADR; its sections are Question, Positions and Outcome.
  - So the dividing line is the outcome. A brainstorm has none, and a
    discussion has one. Neither is a proposal: a proposal that may become an
    ADR is an RFC.

## What this suggests, not yet decided

- The cause of the weak READMEs looks mixed: a gap in the templates (the stubs
  `docs init` writes do not describe the flow, and no root README template
  exists) and stale hand-written text left by the migration. Which weighs more
  was not measured.
- The fix would be two documents with clear jobs: the root README as the
  entry point (what it is, install, use, stack, links) and `docs/README.md`
  as the map of every kind of document and of the flow through them.
- The brainstorm/discussion wording should say the dividing line in the first
  sentence of each folder README, so that it does not depend on reading ADR
  0028.

## Open questions

- Should `docs init` ship a richer docs-root README, or should only this
  repository's be written by hand?
- Should a root README template exist for projects that run `maestro setup`?
- Is the `docs/README.md` map generated from the folder READMEs, or maintained
  by hand with a check that every kind is listed?
- Which ticket carries this work, and does it come before or after the kit
  installation fixes (FIND-INT-093, FIND-INT-081, FIND-INT-082)?

## Where it goes

Nothing here is decided. If the human wants the work done, the path is an RFC
for the README templates and the docs-root map, then a ticket.
