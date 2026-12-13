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

`setup` replaces a delivered file only when its checksum equals the one recorded
in `.maestro/install.json` and differs from the shipped one; any other existing
file that differs from the shipped one is left byte for byte and reported.

- A path reached through a symbolic link is never written.
- A replaced file gets the new checksum in the record; a kept file keeps its
  entry, so `doctor` still reports it as edited.
- The record is the only proof. Without an entry, the file is kept.

## Consequences / trade-offs

- **Gained:** fixes in the kit reach installed projects.
- **Paid:** someone who wants to stay on an old text must change the file. A
  file without a record stays old until the person removes it and runs `setup`.
  Running an older version of the package puts the older text back into files
  nobody edited.

## Validation criteria

Tests with real temporary folders: a recorded and unedited file is replaced and
re-recorded; an edited one, an unrecorded one and one behind a symbolic link are
unchanged and reported.

## Contracts and payloads

`DeliverTemplatesResult` gains two lists of paths relative to the project root,
which `setup` prints:

```ts
{ written: string[]; refreshed: string[]; kept: string[]; records: TemplateRecordEntry[] }
```

The entry in `.maestro/install.json` keeps its form: `{ "path": "how-to/local.md", "checksum": "<sha-256>" }`.
