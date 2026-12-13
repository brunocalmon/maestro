---
ticket: CLAUDE-KIT-002
mode: full
status: ACCEPTED
updated: 2026-12-13
---

# 0035. `maestro config sync` fills the empty `project` values it can detect

**Status:** ACCEPTED

Origin: the [RFC on the life cycle of config, agents, skills and docs](../rfcs/config-agents-skills-docs-lifecycle.md), section "Config that lives".

## Context

`.maestro/config.yaml` is written when absent and later only receives missing keys
(`src/config/write.ts`), so the `project` values stay as they were on the day of
creation (FIND-INT-070). The repository already holds evidence of them in
`package.json`, lock files and `tsconfig.json`. The file is versioned and people
edit it by hand, so writing into it must not destroy what they wrote.

## Options evaluated

| Option | Pros | Cons |
|---|---|---|
| A command that fills only empty values | Never loses a hand-written value; each change is printed | A filled value that is wrong stays until someone edits it |
| A command that overwrites with the detected value | The config follows the repository | Destroys a deliberate value; a wrong detection replaces a right one |
| A hook that syncs on session start | Nobody has to remember it | Changes a versioned file unseen (rejected in the RFC) |

## Decision

`maestro config sync` writes into `project.prog_lang`, `project.runtime`,
`project.package_manager` and `project.test_framework` of
`.maestro/config.yaml` only the values the detection table below gives for keys
that are empty, never changes a filled one, keeps every comment, prints each
change and each difference, and does not write a config it cannot read.

## Consequences / trade-offs

- **Gained:** the four values are filled from evidence with one command, and a
  second run changes nothing.
- **Paid:** detection covers only the files in the table, at the project root: a
  plain JavaScript project gets no `prog_lang`, and a monorepo package below the
  root is not read. Values are compared as exact text, so `nodejs` written by hand
  is reported as different from `Node.js`. The `system` block, `framework` and
  `documentation_style` are not touched. A write renders the file again, so
  untouched lines may be laid out differently (see "What a write changes").
  The file is saved by renaming a temporary file over the target of a symbolic
  link, with the same mode: a failed save leaves it as it was, but the directory
  of the target has to be writable, a hard link to the file is not updated and the
  owner becomes the user who ran the command. There is no lock between two
  concurrent runs.
- **Gained:** a value the command does not write keeps the text the file has, also
  where JavaScript would read it with less precision (a large integer, a long
  decimal, a timestamp).
- **Paid:** a `project` that is an alias, an anchor that would carry a written
  value to another key, a comment that the rewritten text would lose (as one
  beside an alias that gets a value) or a detected key whose value refers to
  itself makes the command write nothing; the person has to edit the file by
  hand.
- **Paid:** a config saved in another encoding (Latin-1, UTF-16) is written by
  neither this command nor the backfill of `setup`; the person has to save it as
  UTF-8. Commands that do not write it still read it, decoded as UTF-8, so a
  value with other bytes reaches them with replacement characters.

## Validation criteria

Tests with real temporary folders:

- each row of the detection table, and each "stays empty" case, gives the stated
  value;
- a filled value that differs, `false` included, is unchanged in the file and
  printed as `kept`;
- every comment of the input file is in the output file, or nothing is written;
- every key and value the command does not write has the same text in the output
  file, indentation and line endings aside, or nothing is written;
- a save that fails leaves the file byte for byte and no temporary file;
- after a first run, a second one leaves the file byte for byte and prints
  `nothing to change`;
- an invalid YAML file and a `project` that is not a block of keys are left byte
  for byte, with exit code 1;
- with no config file, none is created and the exit code is 1.

## Contracts and payloads

### Detection

Files are read in the directory the command runs in, never in a subfolder.
"Dependency" means a key of `dependencies` or of `devDependencies` of
`package.json`. A `package.json` that cannot be read or is not a JSON object gives
no evidence; the lock files and `tsconfig.json` still count.

| Key | Evidence, in order | Value | Stays empty when |
|---|---|---|---|
| `project.prog_lang` | `tsconfig.json` exists; else dependency `typescript` | `TypeScript` | neither is there |
| `project.runtime` | `engines.node` of `package.json` is a non-empty string; else dependency `@types/node` | `Node.js` | neither is there |
| `project.package_manager` | 1. `packageManager` of `package.json`, the text before `@`, when it is `npm`, `pnpm`, `yarn` or `bun`. 2. Else the lock files: `package-lock.json` or `npm-shrinkwrap.json` = `npm`; `pnpm-lock.yaml` = `pnpm`; `yarn.lock` = `yarn`; `bun.lock` or `bun.lockb` = `bun` | that name | no valid `packageManager` and no lock file, or lock files of two or more managers |
| `project.test_framework` | dependency `vitest`, `jest` or `mocha` | `Vitest`, `Jest` or `Mocha` | none of them, or two or more |

The source printed for a value is the file and field that gave it:
`tsconfig.json`, `package.json typescript`, `package.json engines.node`,
`package.json @types/node`, `package.json packageManager`, the name of the lock
file, or `package.json vitest` (`jest`, `mocha`). Of two lock files of one
manager, the first in the order of the table is named (`package-lock.json` before
`npm-shrinkwrap.json`, `bun.lock` before `bun.lockb`).

A key is **empty** when it is absent, `null` or `""`. Any other value is filled.
An absent `project` block counts as four empty keys, and only the detected ones
are added.

### Command

`maestro config sync`, no flags. `--help` prints the usage and exits 0; an
unknown argument or subcommand prints the usage and exits 2.

On this repository (`package_manager` is `""`, the other three are filled and
match):

```text
project.package_manager: set "npm" (package-lock.json)
.maestro/config.yaml: 1 value(s) written
```

A filled value that differs:

```text
project.runtime: kept "Deno"; detected "Node.js" (package.json engines.node)
.maestro/config.yaml: nothing to change
```

Second run, no difference:

```text
.maestro/config.yaml: nothing to change
```

Lines follow the order of the table. Values are printed as JSON strings (a value
that is not a string is printed as JSON). The exit code is 0, differences
included.

Not written, exit code 1, one line on standard error:

```text
.maestro/config.yaml: not read: is not valid UTF-8
.maestro/config.yaml: not read: invalid YAML: Nested mappings are not allowed in compact mappings at line 3, column 14
.maestro/config.yaml: project not completed: is a single value, not a block of keys
.maestro/config.yaml: not found; run maestro setup
```

The first three come from `describeInvalidBlock`, and so do the other reasons a
`project` holds no keys: `is a list, not a block of keys`, `has no value` and,
when there is a value to write, `is an alias, not a block of keys`. An alias with
nothing to write is only reported. `project: {}` is a block with four empty keys.

The command also writes nothing, with one line and exit code 1, when a detected key
holds a value that refers to itself, when the rewritten text would not hold the
same data apart from the new values, the same text of every other key and value,
or every comment, or when it cannot be produced or saved:

```text
.maestro/config.yaml: not written: project.prog_lang refers to itself
.maestro/config.yaml: not written: an anchor would carry a value to another key
.maestro/config.yaml: not written: a value would not be read back as written
.maestro/config.yaml: not written: a comment would be lost
.maestro/config.yaml: not written: REASON
```

The anchor line is for a `project`, or a key to be written, that has an anchor;
any other difference in the data or in the text of a key or value gives the line
about the value read back.

A config is written only when its bytes are valid UTF-8, with or without a byte
order mark. Any other file is left byte for byte by this command and by the
backfill of `setup`. The rule is about writing: a command that does not write the
config decodes such a file as UTF-8, each invalid byte becoming U+FFFD, and uses
what it reads. Two reports about the writing give the file as not read:
`context` (ADR 0036) and the config line of `doctor`,
`.maestro/config.yaml: not read: is not valid UTF-8`.

A file with no content is readable: the four keys are empty, its comments are
kept, and it receives only a `project` block with the detected keys.

### What a write changes

A run that writes no value leaves the file byte for byte. A run that writes one
renders the whole file again. Every other key and value keeps its source text
(`007`, `+5`, `0x1F`, `1e3`, quotes and escapes, the line breaks of a block or
wrapped string), except for its indentation and line endings. The layout around
them may change:

- CRLF line endings become LF, the file ends with a line break, and a byte order
  mark is dropped;
- indentation becomes two spaces per level, a list under a key is indented, and
  the following lines of a wrapped or block string move with it;
- text that starts on the line after its key may move up to the line of the key;
- a comment below a key with nothing after its `:` can move up to the line of the
  written value;
- runs of blank lines become one, and spaces at the end of a line or before a
  comment are removed or reduced;
- `[a,b]` and `{a: b}` become `[ a, b ]` and `{ a: b }`, and a flow list or map
  longer than 80 columns is broken into one item per line.

### Persisted state

Only the values of the written keys change in `.maestro/config.yaml`:

```yaml
project:
  prog_lang: TypeScript
  runtime: Node.js
  package_manager: "npm"
  framework: ""
  test_framework: Vitest
  documentation_style: ""
```

A value written over an existing `""` keeps its quotes, as `package_manager`
does above; a key that was absent is written unquoted.
