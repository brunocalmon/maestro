---
ticket: CLAUDE-FIX-001
mode: full
status: ACCEPTED
updated: 2026-12-13
---

# ADR 0033 — `setup` refreshes a delivered template, runbook or skill that nobody edited

**Status:** ACCEPTED

Origin: the [discussion](../discussions/2026-12-13-antagonist-contract-and-skill-refresh.md).
Addresses [FIND-INT-093](../findings/internal/FIND-INT-093-workflow-skills-are-never-refreshed.md).

## Context

`deliverTemplates` (`src/setup/templates.ts`) never overwrites, so a fix in a
ticket template, a `how-to/` runbook or a workflow skill never reaches a project
that already has the file. `.maestro/install.json` already records the checksum
of what was delivered.

`setup` also copies each skill of `.agents/skills` into `.claude/skills`
(`projectSkills`, `src/skills/project.ts`) and records the copy under
`projections`; `doctor` reports a recorded copy whose content changed. A project
may link `.agents` to `.claude`, as this repository does, and then both paths of a
skill are one folder.

## Options evaluated

| Option | Pros | Cons |
|---|---|---|
| Refresh a file whose checksum equals the recorded one | No new state; covers every delivered file | A file without a record stays old |
| List every earlier delivered checksum, as `src/agents/delivered.ts` does | Also covers a project without a record | One list entry per file and per change, for many files |
| Keep never overwriting and only report | Cannot lose anything | The fix still does not arrive |

## Decision

`setup` writes a delivered file only when nobody else's content is at stake: the
file is absent and its path resolves inside the project, or its checksum equals the
one recorded in `.maestro/install.json` and no symbolic link is in its path, and
in both cases no separate projection source fills that folder.

- A **delivered file** is one that `setup` copies from the package into the ticket
  template folder, `how-to/` or the folder of a workflow skill in
  `.claude/skills/`. The rule holds for every part of `setup` that writes one:
  `deliverTemplates` and the docs layout (`createLayout`, `src/docs/init.ts`).
- A workflow skill has a **separate projection source** when
  `.agents/skills/<name>` is a folder that the projection can copy (neither a link
  nor holding one) and is not the same real folder as `.claude/skills/<name>`.
  A source that the projection cannot copy does not count, so the delivery still
  installs the skill. The projection fills that folder: the delivery neither
  writes nor records anything there, and lists the folder as kept, without
  comparing its files.
- When both paths are one real folder, there is no separate source and the
  delivery applies the rule above. What the projection does there is decided by
  [ADR 0034](0034-skill-projection-writes-like-the-delivery.md).
- While `setup` finds the old docs layout (`oldLayoutFound`, `src/docs/scan.ts`),
  ticket templates wait for `docs migrate`, as today: none is written, replaced or
  listed, and their entries stay. Runbooks and workflow skills follow the rule.
- An absent file that the rule allows is written and recorded.
- A file equal to the shipped one is left, and recorded with that checksum even
  when the record holds an older one.
- Every other delivered file that is not the shipped one is left byte for byte
  and reported: edited, without an entry, a symbolic link (dangling included) or
  behind one, not a regular file, or absent in a folder that resolves outside the
  project.
- A replaced file gets the new checksum; a kept file keeps its entry, so `doctor`
  reports it as edited when its content differs from that entry.

## Consequences / trade-offs

- **Gained:** fixes in the kit reach installed projects.
- **Paid:** someone who wants to stay on an old text must change the file. A
  file without a record stays old until the person removes it and runs `setup`.
  Running an older version of the package that has this rule puts the older text
  back into files nobody edited. A replacement interrupted mid-write leaves a file that
  is kept and reported from then on. A project whose `.claude` links outside it
  receives no new workflow skill, only the report; one whose `.claude` links to
  another folder inside it is never refreshed either. A project with its own
  source for a workflow skill gets no new text for it.

## Validation criteria

Tests with real temporary folders: a recorded and unedited file is replaced and
re-recorded; an edited one, an unrecorded one and one behind a symbolic link are
unchanged and reported; an absent one behind a link that leaves the project is not
written, also when `docs/` itself is that link; a second run changes no delivered
file and no `templates` or `projections` entry. With `.agents` linking to
`.claude`, a recorded and unedited older workflow skill is replaced, and after two
runs neither `setup` nor `doctor` reports it as kept or diverged, by the full path
and by the already configured one. A workflow skill with a separate projection
source is not written by the delivery, which lists its folder as kept; one whose
source in `.agents/skills` is a link is installed by the delivery. In the old docs
layout a recorded and unedited older ticket template stays as it is and is not
listed. The RF-02 row
of `docs/workflow/enforcement-matrix.md` says that `setup` replaces unedited
files.

## Contracts and payloads

`DeliverTemplatesResult` gains two lists of paths relative to the project root,
which `setup` prints:

```ts
{ written: string[]; refreshed: string[]; kept: string[]; records: TemplateRecordEntry[] }
```

The entry in `.maestro/install.json` keeps its form: `{ "path": "how-to/local.md", "checksum": "<sha-256>" }`.
