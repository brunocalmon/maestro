---
ticket: CLAUDE-KIT-002
mode: full
status: ACCEPTED
updated: 2026-12-13
---

# 0036. `maestro context` reports the drift of the config and writes nothing

**Status:** ACCEPTED

Origin: the [RFC on the life cycle of config, agents, skills and docs](../rfcs/config-agents-skills-docs-lifecycle.md), section "Config that lives".

## Context

Nothing tells the user or the maestro that `.maestro/config.yaml` no longer
matches the repository (FIND-INT-070). `config sync`
([ADR 0035](0035-config-sync-fills-empty-project-values.md)) writes, so it
cannot be the thing that runs unasked. A report is needed that is safe to run at
any time and short enough to put into a session.

## Options evaluated

| Option | Pros | Cons |
|---|---|---|
| A read-only command of its own | Safe to run from a hook; silent when all is well | One more command |
| A dry-run flag of `config sync` | Shares the command | A wrong or missing flag writes; blocks outside `project` do not belong to `sync` |
| New lines in `maestro doctor` | One verification surface | `doctor` reports every dependency and runs checks: too long and noisy for a session context |

## Decision

`maestro context` is a read-only command that prints one line per config drift of
the kinds below followed by one reminder line with the fix, prints nothing when
there is no drift, and exits 0 in both cases.

## Consequences / trade-offs

- **Gained:** one short answer to "is the config current?", usable by a person and
  by a hook.
- **Paid:** a value the person chose that differs from the detected one is
  reported on every run, and no command silences it. No command fixes such a
  value or an unreadable file, so for them the reminder line names the file to
  edit. Stale agent definitions, ticket and phase, which the RFC also lists for
  `context`, are not reported.
- **Paid:** for a `project` that is an alias of a block, or one with anchored
  values, the reminder line can name `run maestro config sync`, which then writes
  nothing and says why (ADR 0035).
- **Paid:** a value that refers to itself cannot be printed, so its line only says
  that it does.

## Validation criteria

Tests with real temporary folders: each drift kind alone and all of them together
give the lines below; a synced, complete config gives zero bytes on standard
output; every case exits 0; the files of the folder are the same before and after,
and a folder with no config gets none.

## Contracts and payloads

`maestro context`, no flags, run in the project directory. `--help` prints the
usage and exits 0; an unknown argument prints the usage and exits 2.

### Drift kinds

| Kind | Condition | Line |
|---|---|---|
| Unreadable config | the file is there and cannot be read or is not a block of keys | `config drift: .maestro/config.yaml cannot be read: REASON` (the only drift line) |
| `project` not a block | `project` is there and holds no keys | `config drift: .maestro/config.yaml: project REASON` (no value lines; the missing blocks are still reported) |
| Empty value | the key is empty and the [detection of ADR 0035](0035-config-sync-fills-empty-project-values.md) gives a value | `config drift: project.KEY is empty; detected "VALUE" (SOURCE)` |
| Different value | the key is filled, the detection gives a value and the texts differ | `config drift: project.KEY is "CURRENT"; detected "VALUE" (SOURCE)` |
| Value that refers to itself | the key holds an alias of a value that contains it, and the detection gives a value | `config drift: project.KEY refers to itself; detected "VALUE" (SOURCE)` |
| Missing block | the top-level key `agents` or `workflow` is absent | `config drift: .maestro/config.yaml has no agents block` (or `workflow`) |

For an unreadable config, `REASON` is the one `loadConfigFile` gives. A file
whose bytes are not valid UTF-8 counts as unreadable here, with `is not valid
UTF-8`, because `config sync` does not write it (ADR 0035), although commands
that do not write the config read it. For
`project`, it is `is a single value, not a block of keys`, `is a list, not a block
of keys`, `has no value` or `is an alias, not a block of keys` (an alias of a
value that is not a block). `project: {}` and an absent `project` are four empty
keys. Uppercase words stand for the real
text. A key the detection gives no value for is never reported. Order: the four
`project` keys as in ADR 0035, then `agents`, then `workflow`. With no config
file the command prints nothing: the project has not been set up.

### Reminder line

One line, `fix: ` plus the parts that apply, in this order, joined by `; `:

| Part | Applies to |
|---|---|
| `run maestro config sync` | an empty value |
| `run maestro setup` | a missing block (`setup` backfills it) |
| `edit .maestro/config.yaml` | a different value, one that refers to itself, an unreadable config, `project` not a block |

### Output

```text
config drift: project.runtime is "Deno"; detected "Node.js" (package.json engines.node)
config drift: project.package_manager is empty; detected "npm" (package-lock.json)
config drift: .maestro/config.yaml has no workflow block
fix: run maestro config sync; run maestro setup; edit .maestro/config.yaml
```

With no drift: standard output is empty, with no line break. The entry point of
`src/cli.ts` writes a line break after any output today, so it must write nothing
for an empty one.
