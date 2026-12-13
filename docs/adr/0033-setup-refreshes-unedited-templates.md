---
ticket: CLAUDE-FIX-001
mode: full
status: PROPOSED
updated: 2026-12-13
---

# ADR 0033 — `setup` refreshes a delivered template, runbook or skill that nobody edited

**Status:** PROPOSED

Origin: the [discussion](../discussions/2026-12-13-antagonist-contract-and-skill-refresh.md).
Addresses [FIND-INT-093](../findings/internal/FIND-INT-093-workflow-skills-are-never-refreshed.md).

## Context

`deliverTemplates` (`src/setup/templates.ts`) never overwrites, so a fix in a
ticket template, a `how-to/` runbook or a workflow skill never reaches a project
that already has the file. `.maestro/install.json` already records the checksum
of what was delivered.

## Options evaluated

| Option | Pros | Cons |
|---|---|---|
| Refresh a file whose checksum equals the recorded one | No new state; covers every delivered file | A file without a record stays old |
| List every earlier delivered checksum, as `src/agents/delivered.ts` does | Also covers a project without a record | One list entry per file and per change, for many files |
| Keep never overwriting and only report | Cannot lose anything | The fix still does not arrive |

## Decision

`setup` never writes a delivered file outside the project, and replaces an
existing one only when its checksum equals the one recorded in
`.maestro/install.json` and no symbolic link is in its path.

- A **delivered file** is one that `setup` copies from the package into the ticket
  template folder, `how-to/` or the folder of a workflow skill in
  `.claude/skills/`. The rule holds for every part of `setup` that writes one:
  `deliverTemplates` and the docs layout (`createLayout`, `src/docs/init.ts`).
  Copies projected from these to another tool's folder keep their own rule.
- An absent file is written and recorded when its real folder is inside the
  project.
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
  back into files nobody edited. A project whose `.claude` links outside it receives no new
  workflow skill, only the report.

## Validation criteria

Tests with real temporary folders: a recorded and unedited file is replaced and
re-recorded; an edited one, an unrecorded one and one behind a symbolic link are
unchanged and reported; an absent one behind a link that leaves the project is not
written, also when `docs/` itself is that link; a second run changes no file and
no entry. The RF-02 row of
`docs/workflow/enforcement-matrix.md` says that `setup` replaces unedited files.

## Contracts and payloads

`DeliverTemplatesResult` gains two lists of paths relative to the project root,
which `setup` prints:

```ts
{ written: string[]; refreshed: string[]; kept: string[]; records: TemplateRecordEntry[] }
```

The entry in `.maestro/install.json` keeps its form: `{ "path": "how-to/local.md", "checksum": "<sha-256>" }`.
