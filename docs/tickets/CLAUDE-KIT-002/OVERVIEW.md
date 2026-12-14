# Overview

## Business context

`.maestro/config.yaml` is meant to be the one place for the configuration
decisions of a project. It is only useful while what it says is true.

## Problem

The file is created once and not maintained
([FIND-INT-070](../../findings/internal/FIND-INT-070-config-yaml-is-static.md)).
The `project` values keep what they had at creation, no command updates them, no
code outside the schema reads them, and nothing reports that they are empty or
wrong. In this repository `project.package_manager` is `""` while
`package-lock.json` is at the root.

## Goal

The `project` values that the repository gives evidence for can be filled with one
command without losing a hand-written value, and a maestro session is told at its
start when the config has drifted.

## Scope

- Detection, `config sync`, `context`: `src/config/**`
- Command registration, usage, empty output: `src/cli.ts`
- The session-start hook: `resources/hooks/maestro-context-session.md`
- Tests: `tests/**`
- Version bump of the shipped source: `package.json`, `package-lock.json`, `.version-checksum.json`
- Decisions and their index: `docs/adr/**`
- Status of the finding: `docs/findings/internal/FIND-INT-070-config-yaml-is-static.md`

## Non-scope

- The `system` block, `project.framework` and `project.documentation_style`.
- `maestro config show` and changes to `maestro doctor`.
- Agents, skills and the docs reconcile.
- Everything else in the RFC.

## Acceptance criteria

The test files named here do not exist yet; the implementation creates them.

| # | Criterion (binary) | How to verify |
|---|---|---|
| AC-01 | `config sync` gives each value and each "stays empty" case of the detection table of [ADR 0035](../../adr/0035-config-sync-fills-empty-project-values.md) | `npm run test:tdd -- tests/config-sync.test.ts` |
| AC-02 | `config sync` leaves a filled value unchanged, reports the difference and keeps every comment | the same test file |
| AC-03 | A second `config sync` leaves the file byte for byte and prints `nothing to change` | the same test file |
| AC-04 | An unreadable config, a `project` that is not a block and an absent config are not written, and `config sync` exits 1 | the same test file |
| AC-05 | `context` prints the lines of [ADR 0036](../../adr/0036-context-reports-config-drift.md) for each drift kind and exits 0 | `npm run test:tdd -- tests/config-context.test.ts` |
| AC-06 | With no drift `context` writes zero bytes to standard output | the built binary in a synced project: `maestro context \| wc -c` prints `0` |
| AC-07 | `context` creates and changes no file | `tests/config-context.test.ts` compares the folder before and after |
| AC-08 | The hook gives the JSON of [ADR 0037](../../adr/0037-session-start-hook-gives-context-to-the-maestro.md) only for `agent_type` `maestro` with a drift; it is silent otherwise and with no binary | `npm run test:tdd -- tests/hooks-context-session.test.ts` |
| AC-09 | `setup` installs the hook as one `SessionStart` entry | the same test file |
| AC-10 | The whole project still passes | `npm run verify` exits 0 |
