# CLAUDE-KIT-002 — Evidence of the end-to-end verification

The built binary was run against temporary projects. The tool is a command line program with no deployed environment and no logs, so each case checks three things: the response (standard output and standard error), the exit code, and persistence (the bytes of the files before and after).

## What was run

| Item | Value |
|---|---|
| Commit | `15ee406ae67bb5acd526f91bf25781a5da0adfa1`, branch `feat/CLAUDE-KIT-002` |
| Version | 2.1.126 |
| Node | v22.23.1, Linux |
| Code state | `git status --short -- src resources dist package.json` printed nothing: the code run is the code of the commit |

Each case names its commands, its output, its exit code, the file comparison, the contract it is compared with and its result. The projects were new folders inside a temporary directory, with `HOME` set to an empty folder. `setup` and `doctor` ran with no network (`unshare -rn`). Nothing was installed globally, no Claude session was started, and `setup` and `config sync` never ran on the repository.

Placeholders used in the commands and outputs:

| Placeholder | Meaning |
|---|---|
| `$REPO` | the repository worktree |
| `$P` | the folder of the temporary projects |
| `$T` | the temporary root of the run |
| `$PKG` | a copy of the built package, used by the hook cases that remove the binary |
| `$USER_NAME` | the account name of the machine |

The files a case starts from are listed in the case, or described in its text or note.

## Checks in the repository

`npm run build` (the version checksum check, then `tsc`): exit 0.

`node dist/cli.js context`, read only, on the repository: exit 0.

```text
config drift: project.package_manager is empty; detected "npm" (package-lock.json)
fix: run maestro config sync
```

The drift is real: `project.package_manager` is `""` in the repository's config.

## Results

| Group | Cases | PASS | FAIL |
|---|---|---|---|
| CS — `config sync` | 33 | 33 | 0 |
| DT — the detection table of ADR 0035 | 29 | 29 | 0 |
| CX — `context` | 23 | 23 | 0 |
| HK — `session-start` hook installed by a real `setup` | 10 | 10 | 0 |
| LR — reading commands on a Latin-1 config with a custom docs root | 11 | 11 | 0 |
| Total | 106 | 106 | 0 |

## Corrected

**CX-16** failed in the first run: the "Output" example of ADR 0036 listed `package_manager is empty` before `runtime is "Deno"`, while the order sentence of the same ADR and the binary put `runtime` first. The document was wrong, not the code. The two lines of the example were swapped; no Decision sentence, status or code changed. The case was run again and passes, and the counts above include that run.

## Observations

These did not fail a case.

- CS-19: `project: !!set {}` is refused with `project is a !!set, not a block of keys`. No ADR names this reason.
- LR-11: on the Latin-1 config, `setup` does not project the three agents (`agents.<name>.enabled must be true or false`), because a config that is not read is not backfilled.

## Not exercised

- A real `claude --agent maestro` session. The assumption of ADR 0037 that the event carries `agent_type` stays unverified; the hook was run with the event written by hand.
- Event sources `resume`, `clear` and `compact`; only `startup` was sent.
- A real older `maestro` without `context`; a script that fails stood in for it.
- Skill installation and the Python bridge during `setup`: there was no network and no `uv`.
- macOS and Windows, concurrent runs, running as root, and a change of file owner on save.
- Bytes that are not UTF-8 in a value that reaches an output: the Latin-1 bytes of the reading-command cases are in a comment.
- The test suite and `npm run verify` (AC-10): not part of this verification.

## config sync: fill

### CS-01 — this repository's config and evidence files (a copy)

Contract: ADR 0035, Command: "On this repository (`package_manager` is `""`, the other three are filled and match)" prints `project.package_manager: set "npm" (package-lock.json)` and `.maestro/config.yaml: 1 value(s) written`; "Only the values of the written keys change".

Commands:

```bash
cd $P/p001
node $REPO/dist/cli.js config sync
```

Other files in the folder: `package-lock.json` (100519 bytes); `package.json` (1128 bytes); `tsconfig.json` (632 bytes).

Standard output (96 bytes):

```text
project.package_manager: set "npm" (package-lock.json)
.maestro/config.yaml: 1 value(s) written
```

Standard error: empty (0 bytes)

Exit code: 0

Files: changed: .maestro/config.yaml. Config before: 2818 bytes, sha256 138035f3dba32486; after: 2821 bytes, sha256 8ab0142f6e2d7e08.

```diff
--- before
+++ after
@@ -4,7 +4,7 @@
 project:
   prog_lang: TypeScript
   runtime: Node.js
-  package_manager: ""
+  package_manager: "npm"
   framework: ""
   test_framework: Vitest
   documentation_style: ""
```

Result: **PASS**

### CS-02 — second run on the same project

Contract: Validation criteria: "after a first run, a second one leaves the file byte for byte and prints `nothing to change`".

Commands:

```bash
cd $P/p001
node $REPO/dist/cli.js config sync
```

Other files in the folder: `package-lock.json` (100519 bytes); `package.json` (1128 bytes); `tsconfig.json` (632 bytes).

Standard output (40 bytes):

```text
.maestro/config.yaml: nothing to change
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (4 files, same bytes and modification times). Config: 2821 bytes, sha256 8ab0142f6e2d7e08.

Result: **PASS**

### CS-03 — four values filled, lines in the order of the table

Contract: Command: "Lines follow the order of the table. Values are printed as JSON strings". Persisted state: "A value written over an existing `""` keeps its quotes".

Commands:

```bash
cd $P/p002
node $REPO/dist/cli.js config sync
```

Config before: the default config (appendix).

Other files in the folder: `package.json` = `{"engines":{"node":">=20"},"devDependencies":{"vitest":"5"}}`; `tsconfig.json` = `{}`; `yarn.lock` = ``.

Standard output (259 bytes):

```text
project.prog_lang: set "TypeScript" (tsconfig.json)
project.runtime: set "Node.js" (package.json engines.node)
project.package_manager: set "yarn" (yarn.lock)
project.test_framework: set "Vitest" (package.json vitest)
.maestro/config.yaml: 4 value(s) written
```

Standard error: empty (0 bytes)

Exit code: 0

Files: changed: .maestro/config.yaml. Config before: 3412 bytes, sha256 aaff3508e64ad529; after: 3439 bytes, sha256 6eda5a362262a24f.

```diff
--- before
+++ after
@@ -4,11 +4,11 @@
   exceptions: []
 # Project stack metadata. Describe the current project stack here.
 project:
-  prog_lang: ""
-  runtime: ""
-  package_manager: ""
+  prog_lang: "TypeScript"
+  runtime: "Node.js"
+  package_manager: "yarn"
   framework: ""
-  test_framework: ""
+  test_framework: "Vitest"
   documentation_style: ""
 # Machine/environment profile. "os" is auto-detected; the rest can be filled by asking the agent to interview you.
 system:
```

Result: **PASS**

### CS-04 — no project block: only the detected key is added, unquoted

Contract: Detection: "An absent `project` block counts as four empty keys, and only the detected ones are added." Persisted state: "a key that was absent is written unquoted".

Commands:

```bash
cd $P/p003
node $REPO/dist/cli.js config sync
```

Config before:

```yaml
language:
  default: en_US
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output (93 bytes):

```text
project.prog_lang: set "TypeScript" (tsconfig.json)
.maestro/config.yaml: 1 value(s) written
```

Standard error: empty (0 bytes)

Exit code: 0

Files: changed: .maestro/config.yaml. Config before: 27 bytes, sha256 96447dcdf2a26a59; after: 60 bytes, sha256 ad8bbc35ed083eef.

```diff
--- before
+++ after
@@ -1,2 +1,4 @@
 language:
   default: en_US
+project:
+  prog_lang: TypeScript
```

Result: **PASS**

### CS-05 — a file with no content, only a comment

Contract: Command: "A file with no content is readable: the four keys are empty, its comments are kept, and it receives only a `project` block with the detected keys."

Commands:

```bash
cd $P/p004
node $REPO/dist/cli.js config sync
```

Config before:

```yaml
# mine
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output (93 bytes):

```text
project.prog_lang: set "TypeScript" (tsconfig.json)
.maestro/config.yaml: 1 value(s) written
```

Standard error: empty (0 bytes)

Exit code: 0

Files: changed: .maestro/config.yaml. Config before: 7 bytes, sha256 49cf24c707d61fd3; after: 41 bytes, sha256 5f28ab6b06e6e6ec.

```diff
--- before
+++ after
@@ -1 +1,4 @@
 # mine
+
+project:
+  prog_lang: TypeScript
```

Result: **PASS**

### Detection table and "stays empty" cases

Contract: ADR 0035, Detection, one table row per line below, and "The source printed for a value is the file and field that gave it". Each case is a new folder with the default config and the listed files; the command is `cd $P/<case> && node $REPO/dist/cli.js config sync`. "Config" compares the bytes after the run with the bytes before: the only expected difference is the named key. Standard error was empty and the exit code 0 in every row unless the result says otherwise.

| Case | Row | Files | Standard output | Exit | Config | Result |
|---|---|---|---|---|---|---|
| DT-01 | `prog_lang` = TypeScript | `tsconfig.json` `{}` | `project.prog_lang: set "TypeScript" (tsconfig.json)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `prog_lang` | PASS |
| DT-02 | `prog_lang` = TypeScript | `tsconfig.json` `{}`, `package.json` `{"devDependencies":{"typescript":"7"}}` | `project.prog_lang: set "TypeScript" (tsconfig.json)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `prog_lang` | PASS |
| DT-03 | `prog_lang` = TypeScript | `package.json` `{"devDependencies":{"typescript":"7"}}` | `project.prog_lang: set "TypeScript" (package.json typescript)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `prog_lang` | PASS |
| DT-04 | `runtime` = Node.js | `package.json` `{"engines":{"node":">=20"},"devDependencies":{"@types/node":"26"}}` | `project.runtime: set "Node.js" (package.json engines.node)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `runtime` | PASS |
| DT-05 | `runtime` = Node.js | `package.json` `{"dependencies":{"@types/node":"26"}}` | `project.runtime: set "Node.js" (package.json @types/node)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `runtime` | PASS |
| DT-06 | `package_manager` = pnpm | `package.json` `{"packageManager":"pnpm@9.1.0"}`, `yarn.lock` | `project.package_manager: set "pnpm" (package.json packageManager)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `package_manager` | PASS |
| DT-07 | `package_manager` = yarn | `package.json` `{"packageManager":"deno@2"}`, `yarn.lock` | `project.package_manager: set "yarn" (yarn.lock)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `package_manager` | PASS |
| DT-08 | `package_manager` = npm | `package-lock.json` | `project.package_manager: set "npm" (package-lock.json)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `package_manager` | PASS |
| DT-09 | `package_manager` = npm | `npm-shrinkwrap.json` | `project.package_manager: set "npm" (npm-shrinkwrap.json)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `package_manager` | PASS |
| DT-10 | `package_manager` = pnpm | `pnpm-lock.yaml` | `project.package_manager: set "pnpm" (pnpm-lock.yaml)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `package_manager` | PASS |
| DT-11 | `package_manager` = yarn | `yarn.lock` | `project.package_manager: set "yarn" (yarn.lock)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `package_manager` | PASS |
| DT-12 | `package_manager` = bun | `bun.lock` | `project.package_manager: set "bun" (bun.lock)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `package_manager` | PASS |
| DT-13 | `package_manager` = bun | `bun.lockb` | `project.package_manager: set "bun" (bun.lockb)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `package_manager` | PASS |
| DT-14 | `package_manager` = npm | `package-lock.json` `{}`, `npm-shrinkwrap.json` `{}` | `project.package_manager: set "npm" (package-lock.json)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `package_manager` | PASS |
| DT-15 | `package_manager` = bun | `bun.lock`, `bun.lockb` | `project.package_manager: set "bun" (bun.lock)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `package_manager` | PASS |
| DT-16 | `test_framework` = Vitest | `package.json` `{"devDependencies":{"vitest":"5"}}` | `project.test_framework: set "Vitest" (package.json vitest)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `test_framework` | PASS |
| DT-17 | `test_framework` = Jest | `package.json` `{"dependencies":{"jest":"30"}}` | `project.test_framework: set "Jest" (package.json jest)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `test_framework` | PASS |
| DT-18 | `test_framework` = Mocha | `package.json` `{"devDependencies":{"mocha":"11"}}` | `project.test_framework: set "Mocha" (package.json mocha)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `test_framework` | PASS |
| DT-19 | `package_manager` = yarn | `package.json` `{`, `yarn.lock` | `project.package_manager: set "yarn" (yarn.lock)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `package_manager` | PASS |
| DT-20 | `prog_lang` = TypeScript | `package.json` `[]`, `tsconfig.json` `{}` | `project.prog_lang: set "TypeScript" (tsconfig.json)`<br>`.maestro/config.yaml: 1 value(s) written` | 0 | only `prog_lang` | PASS |
| DT-21 | `prog_lang` stays empty | `package.json` `{"dependencies":{}}` | `.maestro/config.yaml: nothing to change` | 0 | unchanged | PASS |
| DT-22 | `runtime` stays empty | `package.json` `{"engines":{"node":""}}` | `.maestro/config.yaml: nothing to change` | 0 | unchanged | PASS |
| DT-23 | `package_manager` stays empty | `package.json` `{"packageManager":"deno@2"}` | `.maestro/config.yaml: nothing to change` | 0 | unchanged | PASS |
| DT-24 | `package_manager` stays empty | `package-lock.json` `{}`, `yarn.lock` | `.maestro/config.yaml: nothing to change` | 0 | unchanged | PASS |
| DT-25 | `test_framework` stays empty | `package.json` `{"devDependencies":{"ava":"1"}}` | `.maestro/config.yaml: nothing to change` | 0 | unchanged | PASS |
| DT-26 | `test_framework` stays empty | `package.json` `{"devDependencies":{"vitest":"5","jest":"30"}}` | `.maestro/config.yaml: nothing to change` | 0 | unchanged | PASS |
| DT-27 | `runtime` stays empty | `package.json` `{` | `.maestro/config.yaml: nothing to change` | 0 | unchanged | PASS |
| DT-28 | `test_framework` stays empty | `package.json` `null` | `.maestro/config.yaml: nothing to change` | 0 | unchanged | PASS |
| DT-29 | `prog_lang` stays empty | `app/tsconfig.json` `{}` | `.maestro/config.yaml: nothing to change` | 0 | unchanged | PASS |

## config sync: keep a filled value and what was written by hand

### CS-06 — two filled values differ; two empty ones are filled; comments

Contract: Decision: "never changes a filled one, keeps every comment, prints each change and each difference". Command: "The exit code is 0, differences included."

Commands:

```bash
cd $P/p034
node $REPO/dist/cli.js config sync
```

Config before:

```yaml
# my own header
language:
  default: en_US # reply language
  exceptions: []
# about the project
project: # inline on the block
  # about the language
  prog_lang: "" # empty for now
  runtime: Deno # we moved
  package_manager:
  # about the framework
  framework: ""
  test_framework: nodejs
  documentation_style: wiki
# trailing comment
```

Other files in the folder: `package-lock.json` = `{}`; `package.json` = `{"engines":{"node":">=20"},"devDependencies":{"vitest":"5"}}`; `tsconfig.json` = `{}`.

Standard output (304 bytes):

```text
project.prog_lang: set "TypeScript" (tsconfig.json)
project.runtime: kept "Deno"; detected "Node.js" (package.json engines.node)
project.package_manager: set "npm" (package-lock.json)
project.test_framework: kept "nodejs"; detected "Vitest" (package.json vitest)
.maestro/config.yaml: 2 value(s) written
```

Standard error: empty (0 bytes)

Exit code: 0

Files: changed: .maestro/config.yaml. Config before: 341 bytes, sha256 dcafecfda829d872; after: 357 bytes, sha256 95637afe0f3d2c33.

```diff
--- before
+++ after
@@ -3,13 +3,15 @@
   default: en_US # reply language
   exceptions: []
 # about the project
-project: # inline on the block
+project:
+  # inline on the block
   # about the language
-  prog_lang: "" # empty for now
+  prog_lang: "TypeScript" # empty for now
   runtime: Deno # we moved
-  package_manager:
-  # about the framework
+  package_manager: npm # about the framework
+
   framework: ""
   test_framework: nodejs
   documentation_style: wiki
+
 # trailing comment
```

Result: **PASS**

### CS-07 — the ADR's "filled value that differs" example

Contract: Command, "A filled value that differs": `project.runtime: kept "Deno"; detected "Node.js" (package.json engines.node)` then `.maestro/config.yaml: nothing to change`.

Commands:

```bash
cd $P/p035
node $REPO/dist/cli.js config sync
```

Other files in the folder: `package.json` = `{"engines":{"node":">=20"}}`.

Standard output (117 bytes):

```text
project.runtime: kept "Deno"; detected "Node.js" (package.json engines.node)
.maestro/config.yaml: nothing to change
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (2 files, same bytes and modification times). Config: 3414 bytes, sha256 127e76f362358c43.

Result: **PASS**

### CS-08 — false is a filled value

Contract: Validation criteria: "a filled value that differs, `false` included, is unchanged in the file and printed as `kept`".

Commands:

```bash
cd $P/p036
node $REPO/dist/cli.js config sync
```

Config before:

```yaml
project:
  prog_lang: false
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output (109 bytes):

```text
project.prog_lang: kept false; detected "TypeScript" (tsconfig.json)
.maestro/config.yaml: nothing to change
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (2 files, same bytes and modification times). Config: 28 bytes, sha256 e29b578a8c18c908.

Result: **PASS**

### CS-09 — a value that is a list is printed as JSON

Contract: Command: "a value that is not a string is printed as JSON".

Commands:

```bash
cd $P/p037
node $REPO/dist/cli.js config sync
```

Config before:

```yaml
project:
  prog_lang: [TypeScript]
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output (118 bytes):

```text
project.prog_lang: kept ["TypeScript"]; detected "TypeScript" (tsconfig.json)
.maestro/config.yaml: nothing to change
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (2 files, same bytes and modification times). Config: 35 bytes, sha256 43d21d01be957620.

Result: **PASS**

### CS-10 — the text of values that are not written

Contract: What a write changes: "Every other key and value keeps its source text (`007`, `+5`, `0x1F`, `1e3`, quotes and escapes, the line breaks of a block or wrapped string)".

Commands:

```bash
cd $P/p038
node $REPO/dist/cli.js config sync
```

Config before:

```yaml
project:
  prog_lang: ""
  framework: 9007199254740993
channel_id: 1234567890123456789 # chat
ratio: 0.12345678901234567890
at: !!timestamp 2001-01-01T10:00:00.123456Z
a: 007
b: +5
c: 0x1F
d: 1e3
e: "\x41\t"
f: >
  one
  two
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output (93 bytes):

```text
project.prog_lang: set "TypeScript" (tsconfig.json)
.maestro/config.yaml: 1 value(s) written
```

Standard error: empty (0 bytes)

Exit code: 0

Files: changed: .maestro/config.yaml. Config before: 225 bytes, sha256 aff4b462fe9d9e07; after: 235 bytes, sha256 c10911250fe1f4e2.

```diff
--- before
+++ after
@@ -1,5 +1,5 @@
 project:
-  prog_lang: ""
+  prog_lang: "TypeScript"
   framework: 9007199254740993
 channel_id: 1234567890123456789 # chat
 ratio: 0.12345678901234567890
```

Result: **PASS**

### CS-11 — CRLF and a byte order mark

Contract: What a write changes: "CRLF line endings become LF, the file ends with a line break, and a byte order mark is dropped".

Commands:

```bash
cd $P/p039
node $REPO/dist/cli.js config sync
```

Standard output (93 bytes):

```text
project.prog_lang: set "TypeScript" (tsconfig.json)
.maestro/config.yaml: 1 value(s) written
```

Standard error: empty (0 bytes)

Exit code: 0

Files: changed: .maestro/config.yaml. Config before: 242 bytes, sha256 675c273423445ad3; after: 235 bytes, sha256 c10911250fe1f4e2.

```diff
--- before
+++ after
@@ -1,14 +1,14 @@
-﻿project:
-  prog_lang: ""
-  framework: 9007199254740993
-channel_id: 1234567890123456789 # chat
-ratio: 0.12345678901234567890
-at: !!timestamp 2001-01-01T10:00:00.123456Z
-a: 007
-b: +5
-c: 0x1F
-d: 1e3
-e: "\x41\t"
-f: >
-  one
-  two
+project:
+  prog_lang: "TypeScript"
+  framework: 9007199254740993
+channel_id: 1234567890123456789 # chat
+ratio: 0.12345678901234567890
+at: !!timestamp 2001-01-01T10:00:00.123456Z
+a: 007
+b: +5
+c: 0x1F
+d: 1e3
+e: "\x41\t"
+f: >
+  one
+  two
```

Note: the input is the input of CS-10 with a byte order mark and CRLF line endings; the expected output is the output of CS-10.

Result: **PASS**

### CS-12 — symbolic link, mode and hard link

Contract: Consequences: "saved by renaming a temporary file over the target of a symbolic link, with the same mode: (...) a hard link to the file is not updated".

Commands:

```bash
cd $P/p040
node $REPO/dist/cli.js config sync
```

Standard output (89 bytes):

```text
project.package_manager: set "yarn" (yarn.lock)
.maestro/config.yaml: 1 value(s) written
```

Standard error: empty (0 bytes)

Exit code: 0

Files: changed: .maestro/config.yaml, shared/real.yaml. Config before: 3412 bytes, sha256 aaff3508e64ad529; after: 3416 bytes, sha256 b195dd26b26229d5.

```diff
--- before
+++ after
@@ -6,7 +6,7 @@
 project:
   prog_lang: ""
   runtime: ""
-  package_manager: ""
+  package_manager: "yarn"
   framework: ""
   test_framework: ""
   documentation_style: ""
```

Note: `.maestro/config.yaml` is a link to `shared/real.yaml` (the default config, mode 640) and `hard.yaml` is a hard link to the same file. After the run the link is still a link, the target has mode 640 and `package_manager: "yarn"`, `hard.yaml` still has the old bytes and no temporary file is left (all asserted).

Result: **PASS**

## config sync: refusals

### CS-13 — invalid YAML

Contract: Command, "Not written": `.maestro/config.yaml: not read: invalid YAML: ...` (the line and column follow the input).

Commands:

```bash
cd $P/p041
node $REPO/dist/cli.js config sync
```

Config before:

```yaml
language:
  default: en_US
project: prog_lang: x
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output: empty (0 bytes)

Standard error (119 bytes):

```text
.maestro/config.yaml: not read: invalid YAML: Nested mappings are not allowed in compact mappings at line 3, column 10
```

Exit code: 1

Files: unchanged (2 files, same bytes and modification times). Config: 49 bytes, sha256 a1e4a37c64e5f417.

Result: **PASS**

### CS-14 — the whole file is a list

Contract: Decision: "does not write a config it cannot read"; Command: "The first three come from `describeInvalidBlock`".

Commands:

```bash
cd $P/p042
node $REPO/dist/cli.js config sync
```

Config before:

```yaml
- a
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output: empty (0 bytes)

Standard error (63 bytes):

```text
.maestro/config.yaml: not read: is a list, not a block of keys
```

Exit code: 1

Files: unchanged (2 files, same bytes and modification times). Config: 4 bytes, sha256 24f157beb3bb6981.

Result: **PASS**

### CS-15 — project is a single value

Contract: Command, "Not written": `.maestro/config.yaml: project not completed: is a single value, not a block of keys`.

Commands:

```bash
cd $P/p043
node $REPO/dist/cli.js config sync
```

Config before:

```yaml
project: web
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output: empty (0 bytes)

Standard error (84 bytes):

```text
.maestro/config.yaml: project not completed: is a single value, not a block of keys
```

Exit code: 1

Files: unchanged (2 files, same bytes and modification times). Config: 13 bytes, sha256 12fc8fcfad8367cf.

Result: **PASS**

### CS-16 — project is a list

Contract: Command: "so do the other reasons a `project` holds no keys: `is a list, not a block of keys`".

Commands:

```bash
cd $P/p044
node $REPO/dist/cli.js config sync
```

Config before:

```yaml
project: [a, b]
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output: empty (0 bytes)

Standard error (76 bytes):

```text
.maestro/config.yaml: project not completed: is a list, not a block of keys
```

Exit code: 1

Files: unchanged (2 files, same bytes and modification times). Config: 16 bytes, sha256 c8697c9a62c75cf6.

Result: **PASS**

### CS-17 — project has no value

Contract: Command: "`has no value`".

Commands:

```bash
cd $P/p045
node $REPO/dist/cli.js config sync
```

Config before:

```yaml
project: # later
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output: empty (0 bytes)

Standard error (58 bytes):

```text
.maestro/config.yaml: project not completed: has no value
```

Exit code: 1

Files: unchanged (2 files, same bytes and modification times). Config: 17 bytes, sha256 5b1fe1c0d527cf5d.

Result: **PASS**

### CS-18 — project is an alias

Contract: Command: "when there is a value to write, `is an alias, not a block of keys`".

Commands:

```bash
cd $P/p046
node $REPO/dist/cli.js config sync
```

Config before:

```yaml
shared: &s {}
project: *s
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output: empty (0 bytes)

Standard error (78 bytes):

```text
.maestro/config.yaml: project not completed: is an alias, not a block of keys
```

Exit code: 1

Files: unchanged (2 files, same bytes and modification times). Config: 26 bytes, sha256 14d6e89f62f9a69d.

Result: **PASS**

### CS-19 — project is a !!set

Contract: Decision: "does not write a config it cannot read". The ADR does not name this reason.

Commands:

```bash
cd $P/p047
node $REPO/dist/cli.js config sync
```

Config before:

```yaml
project: !!set {}
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output: empty (0 bytes)

Standard error (72 bytes):

```text
.maestro/config.yaml: not read: project is a !!set, not a block of keys
```

Exit code: 1

Files: unchanged (2 files, same bytes and modification times). Config: 18 bytes, sha256 36ba578f63f3dc86.

Result: **PASS**

### CS-20 — a detected key refers to itself

Contract: Command: `.maestro/config.yaml: not written: project.prog_lang refers to itself`.

Commands:

```bash
cd $P/p048
node $REPO/dist/cli.js config sync
```

Config before:

```yaml
project:
  prog_lang: &a [*a]
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output: empty (0 bytes)

Standard error (70 bytes):

```text
.maestro/config.yaml: not written: project.prog_lang refers to itself
```

Exit code: 1

Files: unchanged (2 files, same bytes and modification times). Config: 30 bytes, sha256 36dd336a4dd921cd.

Result: **PASS**

### CS-21 — an anchor would carry the value

Contract: Command: "The anchor line is for a `project`, or a key to be written, that has an anchor".

Commands:

```bash
cd $P/p049
node $REPO/dist/cli.js config sync
```

Config before:

```yaml
project: &p
  framework: x
copy: *p
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output: empty (0 bytes)

Standard error (80 bytes):

```text
.maestro/config.yaml: not written: an anchor would carry a value to another key
```

Exit code: 1

Files: unchanged (2 files, same bytes and modification times). Config: 36 bytes, sha256 f1b06de7d35079ea.

Result: **PASS**

### CS-22 — a value would not be read back

Contract: Command: "any other difference in the data or in the text of a key or value gives the line about the value read back".

Commands:

```bash
cd $P/p050
node $REPO/dist/cli.js config sync
```

Config before:

```yaml
project:
  prog_lang: !!null ""
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output: empty (0 bytes)

Standard error (77 bytes):

```text
.maestro/config.yaml: not written: a value would not be read back as written
```

Exit code: 1

Files: unchanged (2 files, same bytes and modification times). Config: 32 bytes, sha256 bfb5359520a9d352.

Result: **PASS**

### CS-23 — a comment would be lost

Contract: Command: `.maestro/config.yaml: not written: a comment would be lost`.

Commands:

```bash
cd $P/p051
node $REPO/dist/cli.js config sync
```

Config before:

```yaml
x: &e ""
project:
  prog_lang: *e # keep me
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output: empty (0 bytes)

Standard error (59 bytes):

```text
.maestro/config.yaml: not written: a comment would be lost
```

Exit code: 1

Files: unchanged (2 files, same bytes and modification times). Config: 44 bytes, sha256 985f5ca1cd46acdc.

Result: **PASS**

### CS-24 — no config file

Contract: Validation criteria: "with no config file, none is created and the exit code is 1". Command: `.maestro/config.yaml: not found; run maestro setup`.

Commands:

```bash
cd $P/p052
node $REPO/dist/cli.js config sync
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output: empty (0 bytes)

Standard error (51 bytes):

```text
.maestro/config.yaml: not found; run maestro setup
```

Exit code: 1

Files: unchanged (1 files, same bytes and modification times). Config: absent.

Result: **PASS**

### CS-25 — a link to a missing file

Contract: Decision: "does not write a config it cannot read"; "Not written, exit code 1, one line on standard error".

Commands:

```bash
cd $P/p053
node $REPO/dist/cli.js config sync
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output: empty (0 bytes)

Standard error (81 bytes):

```text
.maestro/config.yaml: not read: is a symbolic link to a file that does not exist
```

Exit code: 1

Files: unchanged (2 files, same bytes and modification times). Config: absent.

Result: **PASS**

### CS-26 — a read-only config (run as a non-root user)

Contract: Command: `.maestro/config.yaml: not written: REASON`, one line, exit 1.

Commands:

```bash
cd $P/p054
node $REPO/dist/cli.js config sync
```

Config before: the default config (appendix).

Other files in the folder: `tsconfig.json` = `{}`; `yarn.lock` = ``.

Standard output: empty (0 bytes)

Standard error (169 bytes):

```text
.maestro/config.yaml: not written: EACCES: permission denied, access '$P/p054/.maestro/config.yaml'
```

Exit code: 1

Files: unchanged (3 files, same bytes and modification times). Config: 3412 bytes, sha256 aaff3508e64ad529.

Note: `chmod 400 .maestro/config.yaml` before the run.

Result: **PASS**

### CS-27 — the save fails halfway

Contract: Validation criteria: "a save that fails leaves the file byte for byte and no temporary file".

Commands:

```bash
cd $P/p055
bash -c "trap '' XFSZ; ulimit -f 1; exec node $REPO/dist/cli.js config sync"
```

Other files in the folder: `tsconfig.json` = `{}`; `yarn.lock` = ``.

Standard output: empty (0 bytes)

Standard error (64 bytes):

```text
.maestro/config.yaml: not written: EFBIG: file too large, write
```

Exit code: 1

Files: unchanged (3 files, same bytes and modification times). Config: 4915 bytes, sha256 7d31075343ea18fa.

Note: the config is the default one plus a long comment (more than the 1024 bytes the limit allows). The `.maestro/` folder holds only `config.yaml` after the run, as the file comparison shows.

Result: **PASS**

### CS-28 — `config sync --help`

Contract: Command: "`--help` prints the usage and exits 0".

Commands:

```bash
cd $P/p056
node $REPO/dist/cli.js config sync --help
```

Standard output (218 bytes):

```text
usage: maestro config sync

Fills the empty prog_lang, runtime, package_manager and test_framework of the
project block of .maestro/config.yaml from the files of the current directory.
A filled value is never changed.
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (4 files, same bytes and modification times). Config: 2818 bytes, sha256 138035f3dba32486.

Result: **PASS**

### CS-29 — `config sync --force`

Contract: Command: "an unknown argument or subcommand prints the usage and exits 2".

Commands:

```bash
cd $P/p057
node $REPO/dist/cli.js config sync --force
```

Standard output: empty (0 bytes)

Standard error (218 bytes):

```text
usage: maestro config sync

Fills the empty prog_lang, runtime, package_manager and test_framework of the
project block of .maestro/config.yaml from the files of the current directory.
A filled value is never changed.
```

Exit code: 2

Files: unchanged (4 files, same bytes and modification times). Config: 2818 bytes, sha256 138035f3dba32486.

Result: **PASS**

### CS-30 — `config show`

Contract: Command: "an unknown argument or subcommand prints the usage and exits 2".

Commands:

```bash
cd $P/p058
node $REPO/dist/cli.js config show
```

Standard output: empty (0 bytes)

Standard error (218 bytes):

```text
usage: maestro config sync

Fills the empty prog_lang, runtime, package_manager and test_framework of the
project block of .maestro/config.yaml from the files of the current directory.
A filled value is never changed.
```

Exit code: 2

Files: unchanged (4 files, same bytes and modification times). Config: 2818 bytes, sha256 138035f3dba32486.

Result: **PASS**

## config sync: a config that is not UTF-8

### CS-31 — Latin-1

Contract: Command: "A config is written only when its bytes are valid UTF-8 (...) Any other file is left byte for byte by this command"; `.maestro/config.yaml: not read: is not valid UTF-8`.

Commands:

```bash
cd $P/p059
node $REPO/dist/cli.js config sync
```

Standard output: empty (0 bytes)

Standard error (51 bytes):

```text
.maestro/config.yaml: not read: is not valid UTF-8
```

Exit code: 1

Files: unchanged (2 files, same bytes and modification times). Config: 60 bytes, sha256 78082805292010d8.

Note: input bytes in hexadecimal: `2320636f6e666967757261e7e36f0a70726f6a6563743a0a202070726f675f6c616e673a2022220a20206672616d65776f726b3a2045787072e9730a`.

Result: **PASS**

### CS-32 — UTF-16 with a byte order mark

Contract: Command: "A config is written only when its bytes are valid UTF-8 (...) Any other file is left byte for byte by this command"; `.maestro/config.yaml: not read: is not valid UTF-8`.

Commands:

```bash
cd $P/p060
node $REPO/dist/cli.js config sync
```

Standard output: empty (0 bytes)

Standard error (51 bytes):

```text
.maestro/config.yaml: not read: is not valid UTF-8
```

Exit code: 1

Files: unchanged (2 files, same bytes and modification times). Config: 52 bytes, sha256 ec49b8e2a1d20c0a.

Note: input bytes in hexadecimal: `fffe700072006f006a006500630074003a000a0020002000700072006f0067005f006c0061006e0067003a002000220022000a00`.

Result: **PASS**

### CS-33 — UTF-8 with accents and a byte order mark is written

Contract: Command: "A config is written only when its bytes are valid UTF-8, with or without a byte order mark."

Commands:

```bash
cd $P/p061
node $REPO/dist/cli.js config sync
```

Config before:

```yaml
﻿# configuração
project:
  prog_lang: ""
  framework: Exprés
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output (93 bytes):

```text
project.prog_lang: set "TypeScript" (tsconfig.json)
.maestro/config.yaml: 1 value(s) written
```

Standard error: empty (0 bytes)

Exit code: 0

Files: changed: .maestro/config.yaml. Config before: 66 bytes, sha256 51bbae51776aadbc; after: 73 bytes, sha256 e80deb416d9a3221.

```diff
--- before
+++ after
@@ -1,4 +1,4 @@
-﻿# configuração
+# configuração
 project:
-  prog_lang: ""
+  prog_lang: "TypeScript"
   framework: Exprés
```

Result: **PASS**

## context

### CX-01 — empty value

Contract: ADR 0036, row "Empty value": `config drift: project.KEY is empty; detected "VALUE" (SOURCE)`; fix part for an empty value.

Commands:

```bash
cd $P/p062
node $REPO/dist/cli.js context
```

Other files in the folder: `package-lock.json` (100519 bytes); `package.json` (1128 bytes); `tsconfig.json` (632 bytes).

Standard output (112 bytes):

```text
config drift: project.package_manager is empty; detected "npm" (package-lock.json)
fix: run maestro config sync
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (4 files, same bytes and modification times). Config: 2818 bytes, sha256 138035f3dba32486.

Result: **PASS**

### CX-02 — different value

Contract: ADR 0036, row "Different value".

Commands:

```bash
cd $P/p063
node $REPO/dist/cli.js context
```

Other files in the folder: `package.json` = `{"engines":{"node":">=20"}}`.

Standard output (119 bytes):

```text
config drift: project.runtime is "Deno"; detected "Node.js" (package.json engines.node)
fix: edit .maestro/config.yaml
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (2 files, same bytes and modification times). Config: 3414 bytes, sha256 127e76f362358c43.

Result: **PASS**

### CX-03 — value that refers to itself

Contract: ADR 0036, row "Value that refers to itself".

Commands:

```bash
cd $P/p064
node $REPO/dist/cli.js context
```

Config before:

```yaml
agents: {}
workflow: {}
project:
  prog_lang: &a [*a]
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output (119 bytes):

```text
config drift: project.prog_lang refers to itself; detected "TypeScript" (tsconfig.json)
fix: edit .maestro/config.yaml
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (2 files, same bytes and modification times). Config: 54 bytes, sha256 518b243bd7594fe8.

Result: **PASS**

### CX-04 — missing agents block

Contract: ADR 0036, row "Missing block"; fix `run maestro setup`.

Commands:

```bash
cd $P/p065
node $REPO/dist/cli.js context
```

Standard output (78 bytes):

```text
config drift: .maestro/config.yaml has no agents block
fix: run maestro setup
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (1 files, same bytes and modification times). Config: 2670 bytes, sha256 ce61dedbc29c5d0f.

Note: the config is the default one without the `agents` block.

Result: **PASS**

### CX-05 — missing workflow block

Contract: ADR 0036, row "Missing block"; fix `run maestro setup`.

Commands:

```bash
cd $P/p066
node $REPO/dist/cli.js context
```

Standard output (80 bytes):

```text
config drift: .maestro/config.yaml has no workflow block
fix: run maestro setup
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (1 files, same bytes and modification times). Config: 3030 bytes, sha256 64aac45d28995702.

Note: the config is the default one without the `workflow` block.

Result: **PASS**

### CX-06 — unreadable: invalid YAML, the only drift line

Contract: ADR 0036, row "Unreadable config" (the only drift line).

Commands:

```bash
cd $P/p067
node $REPO/dist/cli.js context
```

Config before:

```yaml
project: prog_lang: x
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output (169 bytes):

```text
config drift: .maestro/config.yaml cannot be read: invalid YAML: Nested mappings are not allowed in compact mappings at line 1, column 10
fix: edit .maestro/config.yaml
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (2 files, same bytes and modification times). Config: 22 bytes, sha256 2c9b2dccd4ee9d53.

Result: **PASS**

### CX-07 — unreadable: the file is a list

Contract: ADR 0036, row "Unreadable config": "is not a block of keys".

Commands:

```bash
cd $P/p068
node $REPO/dist/cli.js context
```

Config before:

```yaml
- a
```

Standard output (113 bytes):

```text
config drift: .maestro/config.yaml cannot be read: is a list, not a block of keys
fix: edit .maestro/config.yaml
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (1 files, same bytes and modification times). Config: 4 bytes, sha256 24f157beb3bb6981.

Result: **PASS**

### CX-08 — unreadable: no read permission

Contract: ADR 0036, row "Unreadable config": "the file is there and cannot be read".

Commands:

```bash
cd $P/p069
chmod 000 .maestro/config.yaml
node $REPO/dist/cli.js context
```

Standard output (100 bytes):

```text
config drift: .maestro/config.yaml cannot be read: permission denied
fix: edit .maestro/config.yaml
```

Standard error: empty (0 bytes)

Exit code: 0

Files: size and modification time of the config unchanged; after restoring the mode its bytes are the default config.

Result: **PASS**

### CX-09 — not valid UTF-8

Contract: ADR 0036: "A file whose bytes are not valid UTF-8 counts as unreadable here, with `is not valid UTF-8`".

Commands:

```bash
cd $P/p070
node $REPO/dist/cli.js context
```

Standard output (101 bytes):

```text
config drift: .maestro/config.yaml cannot be read: is not valid UTF-8
fix: edit .maestro/config.yaml
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (2 files, same bytes and modification times). Config: 60 bytes, sha256 78082805292010d8.

Note: the config has the bytes of CS-31.

Result: **PASS**

### CX-10 — project written as "web"

Contract: ADR 0036, row "`project` not a block": `project REASON`, no value lines.

Commands:

```bash
cd $P/p071
node $REPO/dist/cli.js context
```

Config before:

```yaml
shared: &s web
agents: {}
workflow: {}
project: web
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output (114 bytes):

```text
config drift: .maestro/config.yaml: project is a single value, not a block of keys
fix: edit .maestro/config.yaml
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (2 files, same bytes and modification times). Config: 52 bytes, sha256 28754c2ecbc9016d.

Result: **PASS**

### CX-11 — project written as "[a, b]"

Contract: ADR 0036, row "`project` not a block": `project REASON`, no value lines.

Commands:

```bash
cd $P/p072
node $REPO/dist/cli.js context
```

Config before:

```yaml
shared: &s web
agents: {}
workflow: {}
project: [a, b]
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output (106 bytes):

```text
config drift: .maestro/config.yaml: project is a list, not a block of keys
fix: edit .maestro/config.yaml
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (2 files, same bytes and modification times). Config: 55 bytes, sha256 fd29d11abce59a3b.

Result: **PASS**

### CX-12 — project written as ""

Contract: ADR 0036, row "`project` not a block": `project REASON`, no value lines.

Commands:

```bash
cd $P/p073
node $REPO/dist/cli.js context
```

Config before:

```yaml
shared: &s web
agents: {}
workflow: {}
project: 
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output (88 bytes):

```text
config drift: .maestro/config.yaml: project has no value
fix: edit .maestro/config.yaml
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (2 files, same bytes and modification times). Config: 49 bytes, sha256 c600fe4253bf87c9.

Result: **PASS**

### CX-13 — project written as "*s"

Contract: ADR 0036, row "`project` not a block": `project REASON`, no value lines.

Commands:

```bash
cd $P/p074
node $REPO/dist/cli.js context
```

Config before:

```yaml
shared: &s web
agents: {}
workflow: {}
project: *s
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output (108 bytes):

```text
config drift: .maestro/config.yaml: project is an alias, not a block of keys
fix: edit .maestro/config.yaml
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (2 files, same bytes and modification times). Config: 51 bytes, sha256 79d85b3d2361e9dd.

Result: **PASS**

### CX-14 — project not a block, blocks still reported

Contract: ADR 0036: "(no value lines; the missing blocks are still reported)".

Commands:

```bash
cd $P/p075
node $REPO/dist/cli.js context
```

Config before:

```yaml
project: web
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output (245 bytes):

```text
config drift: .maestro/config.yaml: project is a single value, not a block of keys
config drift: .maestro/config.yaml has no agents block
config drift: .maestro/config.yaml has no workflow block
fix: run maestro setup; edit .maestro/config.yaml
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (2 files, same bytes and modification times). Config: 13 bytes, sha256 12fc8fcfad8367cf.

Result: **PASS**

### CX-15 — an empty project block is four empty keys

Contract: ADR 0036: "`project: {}` and an absent `project` are four empty keys"; "Order: the four `project` keys as in ADR 0035".

Commands:

```bash
cd $P/p076
node $REPO/dist/cli.js context
```

Config before:

```yaml
project: {}
agents: {}
workflow: {}
```

Other files in the folder: `package.json` = `{"engines":{"node":"20"},"devDependencies":{"jest":"30"}}`; `tsconfig.json` = `{}`; `yarn.lock` = ``.

Standard output (355 bytes):

```text
config drift: project.prog_lang is empty; detected "TypeScript" (tsconfig.json)
config drift: project.runtime is empty; detected "Node.js" (package.json engines.node)
config drift: project.package_manager is empty; detected "yarn" (yarn.lock)
config drift: project.test_framework is empty; detected "Jest" (package.json jest)
fix: run maestro config sync
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (4 files, same bytes and modification times). Config: 36 bytes, sha256 cc71d22ee2e0333c.

Result: **PASS**

### CX-16 — the ADR's Output example, line for line

Contract: ADR 0036, "Output": the block `runtime is "Deno"`, then `package_manager is empty`, then `has no workflow block`, then the fix line.

Run again after the example was corrected, with the binary built by `npm run build` (exit 0) from the same commit, on a copy of the project of the first run (same config bytes).

Commands:

```bash
cd $P/p077
HOME=$T/home node $REPO/dist/cli.js context
```

Standard output (303 bytes):

```text
config drift: project.runtime is "Deno"; detected "Node.js" (package.json engines.node)
config drift: project.package_manager is empty; detected "npm" (package-lock.json)
config drift: .maestro/config.yaml has no workflow block
fix: run maestro config sync; run maestro setup; edit .maestro/config.yaml
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (3 files, same bytes and modification times). Config: 3032 bytes, sha256 fc2d4999f685c95f.

Note: the config is the default one without the `workflow` block and with `runtime: Deno`; the folder has `package-lock.json` and `package.json` with `engines.node`. Standard output is equal, byte for byte (`cmp`), to the text block under "Output" in the corrected ADR.

Result: **PASS**

### CX-17 — every part of the fix, in the order of the rule

Contract: ADR 0036: "Order: the four `project` keys as in ADR 0035, then `agents`, then `workflow`" and the Reminder line table.

Commands:

```bash
cd $P/p078
node $REPO/dist/cli.js context
```

Standard output (358 bytes):

```text
config drift: project.runtime is "Deno"; detected "Node.js" (package.json engines.node)
config drift: project.package_manager is empty; detected "npm" (package-lock.json)
config drift: .maestro/config.yaml has no agents block
config drift: .maestro/config.yaml has no workflow block
fix: run maestro config sync; run maestro setup; edit .maestro/config.yaml
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (3 files, same bytes and modification times). Config: 2290 bytes, sha256 583c7369c4906126.

Note: the config of CX-16 also without the `agents` block.

Result: **PASS**

### CX-18 — a key with no evidence is not reported

Contract: ADR 0036: "A key the detection gives no value for is never reported."

Commands:

```bash
cd $P/p079
node $REPO/dist/cli.js context
```

Standard output: empty (0 bytes)

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (1 files, same bytes and modification times). Config: 3414 bytes, sha256 21a11bf1c8966301.

Note: default config with `prog_lang: Rust` and no evidence file.

Result: **PASS**

### CX-19 — no drift after config sync (AC-06)

Contract: ADR 0036: "With no drift: standard output is empty, with no line break."

Commands:

```bash
cd $P/p080
node $REPO/dist/cli.js context
```

Standard output: empty (0 bytes)

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (4 files, same bytes and modification times). Config: 2821 bytes, sha256 8ab0142f6e2d7e08.

Note: `config sync` was run first in this folder.

Result: **PASS**

### CX-20 — no drift, counted through a pipe

Contract: OVERVIEW AC-06: `maestro context | wc -c` prints `0`.

Commands:

```bash
cd $P/p080
node $REPO/dist/cli.js context | wc -c
```

Standard output (2 bytes):

```text
0
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (4 files, same bytes and modification times). Config: 2821 bytes, sha256 8ab0142f6e2d7e08.

Result: **PASS**

### CX-21 — no config file

Contract: ADR 0036: "With no config file the command prints nothing: the project has not been set up." Validation: "a folder with no config gets none".

Commands:

```bash
cd $P/p081
node $REPO/dist/cli.js context
```

Other files in the folder: `tsconfig.json` = `{}`.

Standard output: empty (0 bytes)

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (1 files, same bytes and modification times). Config: absent.

Result: **PASS**

### CX-22 — `context --help`

Contract: ADR 0036: "`--help` prints the usage and exits 0".

Commands:

```bash
cd $P/p082
node $REPO/dist/cli.js context --help
```

Standard output (199 bytes):

```text
usage: maestro context

Prints one line per drift between .maestro/config.yaml and the files of the
current directory, and a line with the fix. Prints nothing when there is no
drift. Writes nothing.
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (4 files, same bytes and modification times). Config: 2818 bytes, sha256 138035f3dba32486.

Result: **PASS**

### CX-23 — `context --json`

Contract: ADR 0036: "an unknown argument prints the usage and exits 2".

Commands:

```bash
cd $P/p083
node $REPO/dist/cli.js context --json
```

Standard output: empty (0 bytes)

Standard error (199 bytes):

```text
usage: maestro context

Prints one line per drift between .maestro/config.yaml and the files of the
current directory, and a line with the fix. Prints nothing when there is no
drift. Writes nothing.
```

Exit code: 2

Files: unchanged (4 files, same bytes and modification times). Config: 2818 bytes, sha256 138035f3dba32486.

Result: **PASS**

## session-start hook installed by a real setup

`setup` was run by the built binary with no network (`unshare -rn`), with `HOME` set to an empty folder and a `PATH` without `maestro`, `uv` and `code-review-graph`, so it could fetch no skill and install nothing. The hook was then run with the command string written in `.claude/settings.json`, the event of the ADR on standard input, `CLAUDE_PROJECT_DIR` set to the project and another folder as working directory. No Claude session was started.

### HK-01 — setup on a new project

Contract: ADR 0037, Validation: "`setup` adds one `SessionStart` entry for the hook"; Persisted state: "`setup` writes `.maestro/hooks/maestro-context-session.sh` and its `SessionStart` entry in `.claude/settings.json`"; Hook: "no matcher".

Commands:

```bash
cd $P/p085
echo '{"approved": true}' | unshare -rn node $REPO/dist/cli.js setup --target claude-code --alias tester
```

Standard output (1668 bytes):

```text
18 hooks installed in .claude/settings.json; alias tester (to change it, edit .maestro/state/user.yaml); agents projected: maestro, executor, antagonist; start the session with `claude --agent maestro`; the installer exited with code 1 while enumerating: no set was installed; Python bridge: code-review-graph is absent and uv isn't available to create the local copy; next: run /setup-matt-pocock-skills in your agent; run 17d67c7cf9f4eec75ac390e90f3049e4
  code-review-graph-stop — event Stop, in .claude/settings.json
  code-review-graph-update — event PostToolUse, in .claude/settings.json
  graph-hint — event PreToolUse, in .claude/settings.json
  guard-approval-gate — event PreToolUse, in .claude/settings.json
  guard-delegation-plan — event PreToolUse, in .claude/settings.json
  guard-destructive — event PreToolUse, in .claude/settings.json
  guard-docs-layout — event PreToolUse, in .claude/settings.json
  guard-fresh-session — event PreToolUse, in .claude/settings.json
  guard-pr-draft — event PreToolUse, in .claude/settings.json
  guard-push — event PreToolUse, in .claude/settings.json
  guard-secrets — event PreToolUse, in .claude/settings.json
  guard-ticket-branch — event PreToolUse, in .claude/settings.json
  maestro-context-session — event SessionStart, in .claude/settings.json
  protect-authorship — event PreToolUse, in .claude/settings.json
  record-fresh-session — event SubagentStart, in .claude/settings.json
  skills-project-session — event SessionStart, in .claude/settings.json
  skills-project — event PostToolUse, in .claude/settings.json
  stop-logbook — event Stop, in .claude/settings.json
```

Standard error: empty (0 bytes)

Exit code: 0

Files: added: 107 entries, first: .agents/, .agents/skills/, .agents/skills/maestro-extension-creator/, .agents/skills/maestro-extension-creator/SKILL.md, .claude/, .claude/agents/, .claude/agents/antagonist.md, .claude/agents/executor.md, .claude/agents/maestro.md, .claude/settings.json, .claude/skills/, .claude/skills/delegate/. Config before: absent; after: 3412 bytes, sha256 aaff3508e64ad529.

Result: **PASS**

The `SessionStart` entry for the hook after the first run:

```json
[
  {
    "hooks": [
      {
        "type": "command",
        "command": "\"$CLAUDE_PROJECT_DIR/.maestro/hooks/maestro-context-session.sh\""
      }
    ]
  }
]
```

### HK-02 — a second setup

Contract: ADR 0037, Validation: "`setup` adds one `SessionStart` entry for the hook"; Persisted state: "`setup` writes `.maestro/hooks/maestro-context-session.sh` and its `SessionStart` entry in `.claude/settings.json`"; Hook: "no matcher".

Commands:

```bash
cd $P/p085
echo '{"approved": true}' | unshare -rn node $REPO/dist/cli.js setup --target claude-code --alias tester
```

Standard output (1701 bytes):

```text
18 hooks installed in .claude/settings.json; alias tester kept (to change it, edit $P/p085/.maestro/state/user.yaml); start the session with `claude --agent maestro`; the installer exited with code 1 while enumerating: no set was installed; Python bridge: code-review-graph is absent and uv isn't available to create the local copy; next: run /setup-matt-pocock-skills in your agent; run 60263a3c520766868143e8f69c307995
  code-review-graph-stop — event Stop, in .claude/settings.json
  code-review-graph-update — event PostToolUse, in .claude/settings.json
  graph-hint — event PreToolUse, in .claude/settings.json
  guard-approval-gate — event PreToolUse, in .claude/settings.json
  guard-delegation-plan — event PreToolUse, in .claude/settings.json
  guard-destructive — event PreToolUse, in .claude/settings.json
  guard-docs-layout — event PreToolUse, in .claude/settings.json
  guard-fresh-session — event PreToolUse, in .claude/settings.json
  guard-pr-draft — event PreToolUse, in .claude/settings.json
  guard-push — event PreToolUse, in .claude/settings.json
  guard-secrets — event PreToolUse, in .claude/settings.json
  guard-ticket-branch — event PreToolUse, in .claude/settings.json
  maestro-context-session — event SessionStart, in .claude/settings.json
  protect-authorship — event PreToolUse, in .claude/settings.json
  record-fresh-session — event SubagentStart, in .claude/settings.json
  skills-project-session — event SessionStart, in .claude/settings.json
  skills-project — event PostToolUse, in .claude/settings.json
  stop-logbook — event Stop, in .claude/settings.json
```

Standard error: empty (0 bytes)

Exit code: 0

Files: changed: .agents/skills/maestro-extension-creator/SKILL.md (modification time only), .claude/settings.json (modification time only), .claude/skills/maestro-extension-creator/SKILL.md (modification time only), .maestro/approved-commands.json (modification time only), .maestro/install.json. Config before: 3412 bytes, sha256 aaff3508e64ad529; after: 3412 bytes, sha256 aaff3508e64ad529.

Result: **PASS**

The `SessionStart` entry for the hook after the second run:

```json
[
  {
    "hooks": [
      {
        "type": "command",
        "command": "\"$CLAUDE_PROJECT_DIR/.maestro/hooks/maestro-context-session.sh\""
      }
    ]
  }
]
```

The installed script, `.maestro/hooks/maestro-context-session.sh`:

```bash
#!/usr/bin/env bash
HOOK_INPUT=$(cat)
decision=allow
message=''
context=''
PROJECT_DIR="${CLAUDE_PROJECT_DIR:-$PWD}"
_hook_flat=$(printf '%s' "$HOOK_INPUT" | tr '\n' ' ')
_hook_str() { printf '%s' "$_hook_flat" | sed -n "s/.*\"$1\"[[:space:]]*:[[:space:]]*\"\\(\\([^\"\\\\]\\|\\\\.\\)*\\)\".*/\\1/p" | head -n 1; }
HOOK_TOOL=$(_hook_str tool_name)
HOOK_SESSION=$(_hook_str session_id)
HOOK_PROMPT=$(_hook_str prompt)
HOOK_FILE=$(_hook_str file_path)
[ -n "$HOOK_FILE" ] || HOOK_FILE=$(_hook_str path)
_hook_commands() { printf '%s' "$_hook_flat" | LC_ALL=C awk -v mode="$1" '
  function item(s) { if (mode == "list") printf "%s", s }
  function rest(s) { if (mode == "rest") printf "%s", s }
  {
    n = split($0, part, "\"")
    rest(part[1])
    for (i = 2; i <= n; i += 2) {
      key = part[i]; whole = 1
      take = depth == 1 || value
      if (take) { item(sep part[i]); sep = "\n" }
      if (!depth) rest("\"" part[i])
      while (i < n) {
        len = length(part[i]); slashes = 0
        while (slashes < len && substr(part[i], len - slashes, 1) == "\\") slashes++
        if (slashes % 2 == 0) break
        i++; whole = 0
        if (take) item("\"" part[i])
        if (!depth) rest("\"" part[i])
      }
      if (!depth && i < n) rest("\"")
      after = part[i + 1]
      value = depth == 2 && kind == "{" && whole && key == "command" && after ~ /^[ \t\r]*:[ \t\r]*$/
      if (!depth && whole && key == "commands" && match(after, /^[ \t\r]*:[ \t\r]*\[/)) {
        rest(substr(after, 1, RLENGTH)); after = substr(after, RLENGTH + 1); depth = 1
      }
      if (!depth) { rest(after); continue }
      len = length(after)
      for (j = 1; j <= len && depth; j++) {
        c = substr(after, j, 1)
        if (c == "[" || c == "{") { if (++depth == 2) kind = c }
        else if (c == "]" || c == "}") depth--
      }
      if (!depth) rest(substr(after, j - 1))
    }
  }'; }
_hook_list=''
case "$_hook_flat" in
  *'"commands"'*)
    # When awk fails, the raw event is judged, one string per line, as a batch is.
    if _hook_list=$(_hook_commands list) && _hook_rest=$(_hook_commands rest); then _hook_flat=$_hook_rest
    else _hook_list=$(printf '%s' "$HOOK_INPUT" | tr '"' '\n'); _hook_flat=$HOOK_INPUT; fi ;;
esac
HOOK_COMMAND=$(_hook_str command)
if [ -z "$HOOK_COMMAND" ]; then
  _hook_lang=$(_hook_str language)
  case "${_hook_lang:-shell}" in shell|bash|sh|zsh) HOOK_COMMAND=$(_hook_str code) ;; esac
fi
[ -n "$HOOK_COMMAND" ] || HOOK_COMMAND=$_hook_list

HOOK_EVENT="session-start"
HOOK_TARGET_EVENT="SessionStart"
MAESTRO_BIN_maestro='$REPO/dist/cli.js'

# >>> hook fragment
if [ "$(_hook_str agent_type)" = maestro ]; then
  _maestro="${MAESTRO_BIN_maestro:-}"
  [ -f "$_maestro" ] || _maestro=$(command -v maestro 2>/dev/null)
  if [ -n "$_maestro" ]; then
    case "$_maestro" in
      *.js) _report=$(cd "$PROJECT_DIR" 2>/dev/null && node "$_maestro" context 2>/dev/null) ;;
      *) _report=$(cd "$PROJECT_DIR" 2>/dev/null && "$_maestro" context 2>/dev/null) ;;
    esac && context=$_report
  fi
fi

# <<< hook fragment

_hook_mode() { printf '%s' "$HOOK_INPUT" | tr '\n' ' ' | LC_ALL=C awk '
  {
    n = split($0, part, "\"")
    for (i = 1; i <= n; i++) {
      len = length(part[i])
      for (j = 1; j <= len; j++) {
        c = substr(part[i], j, 1)
        if (c == "{" || c == "[") { if (!depth && (opened++ || c != "{")) bad = 1; depth++ }
        else if (c == "}" || c == "]") { if (--depth < 0) bad = 1 }
        else if (!depth && c != " " && c != "\t" && c != "\r") bad = 1
      }
      if (i == n) break
      first = ++i
      while (i < n) {
        len = length(part[i]); slashes = 0
        while (slashes < len && substr(part[i], len - slashes, 1) == "\\") slashes++
        if (slashes % 2 == 0) break
        i++
      }
      if (i == n || !depth) { bad = 1; break }
      if (value) { if (first == i) mode = part[i]; value = 0 }
      else if (depth == 1 && first == i && part[i] == "permission_mode" && part[i + 1] ~ /^[ \t\r]*:[ \t\r]*$/) { found++; value = 1 }
    }
  }
  END { if (!bad && !depth && found == 1) print mode }'; }
_hook_json() { LC_ALL=C awk '
  BEGIN { for (i = 1; i < 32; i++) code[sprintf("%c", i)] = sprintf("\\u%04x", i) }
  {
    if (NR > 1) printf "\\n"
    len = length($0)
    for (i = 1; i <= len; i++) {
      c = substr($0, i, 1)
      if (c == "\\" || c == "\"") printf "\\%s", c
      else if (c in code) printf "%s", code[c]
      else printf "%s", c
    }
  }'; }

# Emits the decision the fragment set. Without this, the fragment doesn't block.
case "$decision" in
  deny) printf '%s\n' "$message" >&2; exit 2 ;;
  ask)
    if [ "$HOOK_TARGET_EVENT" = PreToolUse ]; then
      case "$(_hook_mode)" in
        default|acceptEdits|auto|dontAsk)
          _hook_why=$(printf '%s' "$message" | _hook_json) &&
            printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"%s"}}\n' "$_hook_why" &&
            exit 0 ;;
      esac
    fi
    printf '%s\n' "$message" >&2; exit 2 ;;
esac
if [ -n "$context" ]; then
  _hook_ctx=$(printf '%s' "$context" | tr '\n' ' ' | sed 's/\\/\\\\/g; s/"/\\"/g')
  printf '{"hookSpecificOutput":{"hookEventName":"%s","additionalContext":"%s"}}\n' "$HOOK_TARGET_EVENT" "$_hook_ctx"
fi
exit 0
```

The `project` block that `setup` wrote:

```yaml
project:
  prog_lang: ""
  runtime: ""
  package_manager: ""
  framework: ""
  test_framework: ""
  documentation_style: ""
```

### HK-03 — maestro agent with drift

Contract: ADR 0037, Output: the JSON with `additionalContext` `config drift: project.package_manager is empty; detected "npm" (package-lock.json) fix: run maestro config sync`.

Commands:

```bash
export CLAUDE_PROJECT_DIR=$P/p085
cd $P/p084
echo '{"session_id":"abc123","transcript_path":"/home/user/.claude/projects/app/abc123.jsonl","cwd":"/home/user/app","hook_event_name":"SessionStart","source":"startup","agent_type":"maestro"}' \
  | bash -c '"$CLAUDE_PROJECT_DIR/.maestro/hooks/maestro-context-session.sh"'
```

Standard output (192 bytes):

```text
{"hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"config drift: project.package_manager is empty; detected \"npm\" (package-lock.json) fix: run maestro config sync"}}
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (72 files, same bytes and modification times). Config: 3419 bytes, sha256 7f0f384bee78b934.

Note: the project of HK-01, after `config sync` and then `package_manager` set back to `""` by hand, so that one drift is left.

Result: **PASS**

### HK-04 — another agent

Contract: ADR 0037, Validation: "no `agent_type`, or another one: no output".

Commands:

```bash
export CLAUDE_PROJECT_DIR=$P/p085
cd $P/p084
echo '{"session_id":"abc123","transcript_path":"/home/user/.claude/projects/app/abc123.jsonl","cwd":"/home/user/app","hook_event_name":"SessionStart","source":"startup","agent_type":"executor"}' \
  | bash -c '"$CLAUDE_PROJECT_DIR/.maestro/hooks/maestro-context-session.sh"'
```

Standard output: empty (0 bytes)

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (72 files, same bytes and modification times). Config: 3419 bytes, sha256 7f0f384bee78b934.

Note: the project of HK-01, after `config sync` and then `package_manager` set back to `""` by hand, so that one drift is left.

Result: **PASS**

### HK-05 — no agent_type

Contract: ADR 0037, Validation: "no `agent_type`, or another one: no output".

Commands:

```bash
export CLAUDE_PROJECT_DIR=$P/p085
cd $P/p084
echo '{"session_id":"abc123","transcript_path":"/home/user/.claude/projects/app/abc123.jsonl","cwd":"/home/user/app","hook_event_name":"SessionStart","source":"startup"}' \
  | bash -c '"$CLAUDE_PROJECT_DIR/.maestro/hooks/maestro-context-session.sh"'
```

Standard output: empty (0 bytes)

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (72 files, same bytes and modification times). Config: 3419 bytes, sha256 7f0f384bee78b934.

Note: the project of HK-01, after `config sync` and then `package_manager` set back to `""` by hand, so that one drift is left.

Result: **PASS**

### HK-06 — maestro agent with no drift

Contract: ADR 0037, Validation: "`agent_type` `maestro` and no drift: no output".

Commands:

```bash
export CLAUDE_PROJECT_DIR=$P/p085
cd $P/p084
echo '{"session_id":"abc123","transcript_path":"/home/user/.claude/projects/app/abc123.jsonl","cwd":"/home/user/app","hook_event_name":"SessionStart","source":"startup","agent_type":"maestro"}' \
  | bash -c '"$CLAUDE_PROJECT_DIR/.maestro/hooks/maestro-context-session.sh"'
```

Standard output: empty (0 bytes)

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (72 files, same bytes and modification times). Config: 3422 bytes, sha256 eebd9b0f1af4d8dc.

Note: the same project after `config sync`.

Result: **PASS**

### HK-07 — recorded binary present (control for HK-08)

Contract: ADR 0037, Hook: "takes the binary from `MAESTRO_BIN_maestro` when that file exists".

Commands:

```bash
export CLAUDE_PROJECT_DIR=$P/p086
cd $P/p084
echo '{"session_id":"abc123","transcript_path":"/home/user/.claude/projects/app/abc123.jsonl","cwd":"/home/user/app","hook_event_name":"SessionStart","source":"startup","agent_type":"maestro"}' \
  | bash -c '"$CLAUDE_PROJECT_DIR/.maestro/hooks/maestro-context-session.sh"'
```

Standard output (281 bytes):

```text
{"hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"config drift: project.runtime is empty; detected \"Node.js\" (package.json engines.node) config drift: project.package_manager is empty; detected \"npm\" (package-lock.json) fix: run maestro config sync"}}
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (72 files, same bytes and modification times). Config: 3412 bytes, sha256 aaff3508e64ad529.

Note: to remove the binary without touching the build, `setup` was run from a copy of the built package (`$PKG`: `dist/`, `resources/`, `package.json`, a link to `node_modules/`), so the hook recorded `$PKG/dist/cli.js`.

Result: **PASS**

### HK-08 — no binary

Contract: ADR 0037, Validation: "`agent_type` `maestro` and no `maestro` on `PATH` nor recorded: no output".

Commands:

```bash
export CLAUDE_PROJECT_DIR=$P/p086
cd $P/p084
echo '{"session_id":"abc123","transcript_path":"/home/user/.claude/projects/app/abc123.jsonl","cwd":"/home/user/app","hook_event_name":"SessionStart","source":"startup","agent_type":"maestro"}' \
  | bash -c '"$CLAUDE_PROJECT_DIR/.maestro/hooks/maestro-context-session.sh"'
```

Standard output: empty (0 bytes)

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (72 files, same bytes and modification times). Config: 3412 bytes, sha256 aaff3508e64ad529.

Note: `$PKG/dist/cli.js` was deleted; `PATH` has no `maestro`.

Result: **PASS**

### HK-09 — recorded binary gone, maestro on PATH

Contract: ADR 0037, Hook: "else from `PATH`".

Commands:

```bash
export CLAUDE_PROJECT_DIR=$P/p086
cd $P/p084
echo '{"session_id":"abc123","transcript_path":"/home/user/.claude/projects/app/abc123.jsonl","cwd":"/home/user/app","hook_event_name":"SessionStart","source":"startup","agent_type":"maestro"}' \
  | bash -c '"$CLAUDE_PROJECT_DIR/.maestro/hooks/maestro-context-session.sh"'
```

Standard output (281 bytes):

```text
{"hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"config drift: project.runtime is empty; detected \"Node.js\" (package.json engines.node) config drift: project.package_manager is empty; detected \"npm\" (package-lock.json) fix: run maestro config sync"}}
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (72 files, same bytes and modification times). Config: 3412 bytes, sha256 aaff3508e64ad529.

Note: `PATH` also has a `maestro` script that runs `$REPO/dist/cli.js`.

Result: **PASS**

### HK-10 — a maestro that fails, as an older one does

Contract: ADR 0037, Consequences: "A failing or older `maestro` without the `context` command is silent too."

Commands:

```bash
export CLAUDE_PROJECT_DIR=$P/p086
cd $P/p084
echo '{"session_id":"abc123","transcript_path":"/home/user/.claude/projects/app/abc123.jsonl","cwd":"/home/user/app","hook_event_name":"SessionStart","source":"startup","agent_type":"maestro"}' \
  | bash -c '"$CLAUDE_PROJECT_DIR/.maestro/hooks/maestro-context-session.sh"'
```

Standard output: empty (0 bytes)

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (72 files, same bytes and modification times). Config: 3412 bytes, sha256 aaff3508e64ad529.

Note: `PATH` has a `maestro` that prints on both streams and exits 2.

Result: **PASS**

## reading commands on a Latin-1 config with a custom docs root

A git repository with `.claude/settings.json`, the ticket template under `documentation/tickets/_template/` and this config, saved as Latin-1 (hexadecimal `2320636f6e666967757261e7e36f0a776f726b666c6f773a0a2020646f63733a0a20202020726f6f743a20646f63756d656e746174696f6e0a202020206164723a20646f63756d656e746174696f6e2f6164720a`):

```yaml
# configuração
workflow:
  docs:
    root: documentation
    adr: documentation/adr
```

The commands run one after the other in this repository. In every case the config must keep its bytes and no `docs/` folder may appear.

### LR-01 — `ticket init --ticket TKT-1 --mode full`

Contract: ADR 0035, Command: "a command that does not write the config decodes such a file as UTF-8, each invalid byte becoming U+FFFD, and uses what it reads."

Commands:

```bash
cd $P/p087
node $REPO/dist/cli.js ticket init --ticket TKT-1 --mode full
```

Standard output (428 bytes):

```text
OK I2 template found at documentation/tickets/_template/
OK I3 documentation/tickets/TKT-1/ does not exist
OK I4 copied documentation/tickets/_template/ without adr/0001-decision-template.md
OK I5 INDEX.md: ticket TKT-1, mode full, status DRAFT, updated 2026-12-13
OK I6 created PROGRESS.yaml and NEXT-SESSION.md
OK I7 created documentation/tickets/TKT-1/
next: fill the placeholders of INDEX.md, then run maestro ticket status
```

Standard error: empty (0 bytes)

Exit code: 0

Files: added: 18 entries, first: documentation/tickets/TKT-1/, documentation/tickets/TKT-1/ARCHITECTURE.md, documentation/tickets/TKT-1/AUDIT.md, documentation/tickets/TKT-1/FINDINGS.md, documentation/tickets/TKT-1/INDEX.md, documentation/tickets/TKT-1/LOGBOOK.md, documentation/tickets/TKT-1/METHODOLOGY.md, documentation/tickets/TKT-1/NEXT-SESSION.md, documentation/tickets/TKT-1/OVERVIEW.md, documentation/tickets/TKT-1/PROGRESS.yaml, documentation/tickets/TKT-1/QUESTIONS.md, documentation/tickets/TKT-1/REFERENCES.md. Config before: 84 bytes, sha256 5ccaf56025d6039e; after: 84 bytes, sha256 5ccaf56025d6039e.

Result: **PASS**

### LR-02 — `ticket progress set --ticket TKT-1 --phase 1 --category analysis --status done`

Contract: ADR 0035, Command: "a command that does not write the config decodes such a file as UTF-8, each invalid byte becoming U+FFFD, and uses what it reads."

Commands:

```bash
cd $P/p087
node $REPO/dist/cli.js ticket progress set --ticket TKT-1 --phase 1 --category analysis --status done
```

Standard output (166 bytes):

```text
OK P1 ticket TKT-1
OK P2 documentation/tickets/TKT-1/PROGRESS.yaml valid, 0 entries
OK P3 wrote documentation/tickets/TKT-1/PROGRESS.yaml
OK P4 phase 1 analysis done
```

Standard error: empty (0 bytes)

Exit code: 0

Files: changed: documentation/tickets/TKT-1/PROGRESS.yaml. Config before: 84 bytes, sha256 5ccaf56025d6039e; after: 84 bytes, sha256 5ccaf56025d6039e.

Result: **PASS**

### LR-03 — `ticket status --ticket TKT-1`

Contract: ADR 0035, Command: "a command that does not write the config decodes such a file as UTF-8, each invalid byte becoming U+FFFD, and uses what it reads."

Commands:

```bash
cd $P/p087
node $REPO/dist/cli.js ticket status --ticket TKT-1
```

Standard output (393 bytes):

```text
Wayfinder - TKT-1
Ticket:     TKT-1
Mode:       full
Status:     DRAFT
Branch:     main
Worktree:   $P/p087 (primary)
Clean tree: no (1 changed)

Done: phase 1
Now:  none
Next: none

Next-session prompt (documentation/tickets/TKT-1/NEXT-SESSION.md):
unknown (documentation/tickets/TKT-1/NEXT-SESSION.md: the block is empty)
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (32 files, same bytes and modification times). Config: 84 bytes, sha256 5ccaf56025d6039e.

Result: **PASS**

### LR-04 — `ticket check --ticket TKT-1`

Contract: ADR 0035, Command: "a command that does not write the config decodes such a file as UTF-8, each invalid byte becoming U+FFFD, and uses what it reads."

Commands:

```bash
cd $P/p087
node $REPO/dist/cli.js ticket check --ticket TKT-1
```

Standard output (1591 bytes):

```text
OK T1 INDEX.md: ticket TKT-1, mode full
OK T2 required files exist
OK T3 PROGRESS.yaml valid, 1 entries
OK T4 NEXT-SESSION.md has its two markers
OK G1 branch main exists
OK G2 worktree is registered
OK G3 no done phase has a branch unmerged into main
WARN L1 phase 1 is done in PROGRESS.yaml but LOGBOOK.md has no dated entry that mentions it; the LOGBOOK wins
OK L2 LOGBOOK.md has no dated entry that needs a Records line
OK L3 no Records line lists a path
OK O1 no record cites evidence outside the repository
OK K1 every ADR of the ticket cites its origin
OK K2 every accepted RFC of the ticket is cited by an ADR
OK K3 not a new task; no PRD required
OK S1 layout: documentation/ holds only the kinds and README.md
OK C1 every page that ticket init creates is present
OK C2 INDEX.md: status DRAFT
OK C3 every relative link of INDEX.md resolves
OK C4 adr/000-index.md lists the ADRs of the ticket
OK C5 0 finding(s) in FINDINGS.md have the fields of the contract
OK C7 LOGBOOK.md is not in HEAD yet; there is nothing to keep
OK C8 no test file has a forbidden pattern
WARN C9 OVERVIEW.md has no `## Scope` section with globs between backticks; changed files are not judged
OK C10 INDEX.md lists every page of the ticket
OK D1 no delegation is recorded and no agent is above its default model
OK C6 the rounds of AUDIT.md and the verdict the status needs
OK C11 every briefing has its result
OK C12 every briefing has its seven sections in order
OK C13 every antagonist result has its criteria and verdict
OK C14 no delegation record: no plan is required yet
check: 28 OK, 2 WARN, 0 FAIL
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (32 files, same bytes and modification times). Config: 84 bytes, sha256 5ccaf56025d6039e.

Result: **PASS**

### LR-05 — `docs init`

Contract: ADR 0035, Command: "a command that does not write the config decodes such a file as UTF-8, each invalid byte becoming U+FFFD, and uses what it reads."

Commands:

```bash
cd $P/p087
node $REPO/dist/cli.js docs init
```

Standard output (734 bytes):

```text
OK D1 docs root documentation/ in $P/p087
OK D2 documentation/tickets/ already present; created README.md
OK D2 created documentation/findings/ with README.md
OK D2 created documentation/adr/ with README.md
OK D2 created documentation/rfcs/ with README.md
OK D2 created documentation/prds/ with README.md
OK D2 created documentation/brainstorms/ with README.md
OK D2 created documentation/discussions/ with README.md
OK D2 created documentation/issues/ with README.md
OK D2 created documentation/workflow/ with README.md
OK D2 created documentation/agents/ with README.md
OK D3 documentation/tickets/_template/ already present
OK D4 created documentation/README.md
```

Standard error: empty (0 bytes)

Exit code: 0

Files: added: 23 entries, first: documentation/README.md, documentation/adr/, documentation/adr/README.md, documentation/agents/, documentation/agents/README.md, documentation/brainstorms/, documentation/brainstorms/README.md, documentation/discussions/, documentation/discussions/README.md, documentation/findings/, documentation/findings/README.md, documentation/findings/archived/. Config before: 84 bytes, sha256 5ccaf56025d6039e; after: 84 bytes, sha256 5ccaf56025d6039e.

Result: **PASS**

### LR-06 — `docs new rfc moved`

Contract: ADR 0035, Command: "a command that does not write the config decodes such a file as UTF-8, each invalid byte becoming U+FFFD, and uses what it reads."

Commands:

```bash
cd $P/p087
node $REPO/dist/cli.js docs new rfc moved
```

Standard output (207 bytes):

```text
OK N1 docs root documentation/ in $P/p087
OK N2 documentation/rfcs/ exists
OK N4 author $USER_NAME
OK N5 created documentation/rfcs/moved.md
```

Standard error: empty (0 bytes)

Exit code: 0

Files: added: documentation/rfcs/moved.md. Config before: 84 bytes, sha256 5ccaf56025d6039e; after: 84 bytes, sha256 5ccaf56025d6039e.

Result: **PASS**

### LR-07 — `docs status`

Contract: ADR 0035, Command: "a command that does not write the config decodes such a file as UTF-8, each invalid byte becoming U+FFFD, and uses what it reads."

Commands:

```bash
cd $P/p087
node $REPO/dist/cli.js docs status
```

Standard output (441 bytes):

```text
OK S1 docs root documentation/ in $P/p087
OK S2 tickets: 1 document
OK S2 findings: 0 documents (empty)
OK S2 adr: 0 documents (empty)
OK S2 rfcs: 1 document
OK S2 prds: 0 documents (empty)
OK S2 brainstorms: 0 documents (empty)
OK S2 discussions: 0 documents (empty)
OK S2 issues: 0 documents (empty)
OK S2 workflow: 0 documents (empty)
OK S2 agents: 0 documents (empty)
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (44 files, same bytes and modification times). Config: 84 bytes, sha256 5ccaf56025d6039e.

Result: **PASS**

### LR-08 — `context`

Contract: ADR 0035: "Two reports about the writing give the file as not read: `context` (ADR 0036) and the config line of `doctor`, `.maestro/config.yaml: not read: is not valid UTF-8`".

Commands:

```bash
cd $P/p087
node $REPO/dist/cli.js context
```

Standard output (101 bytes):

```text
config drift: .maestro/config.yaml cannot be read: is not valid UTF-8
fix: edit .maestro/config.yaml
```

Standard error: empty (0 bytes)

Exit code: 0

Files: unchanged (44 files, same bytes and modification times). Config: 84 bytes, sha256 5ccaf56025d6039e.

Result: **PASS**

### LR-09 — `doctor`

Contract: ADR 0035: "Two reports about the writing give the file as not read: `context` (ADR 0036) and the config line of `doctor`, `.maestro/config.yaml: not read: is not valid UTF-8`".

Commands:

```bash
cd $P/p087
unshare -rn node $REPO/dist/cli.js doctor
```

Standard output: empty (0 bytes)

Standard error (940 bytes):

```text
absent  code-review-graph
        code-review-graph is a Python tool installed by uv, not an npm package; create the project's local copy via setup's explicit bridge, or make it available on PATH
agent profile: <config>: maestro — seção ausente
ok      skills — No project skills found.
Try listing global skills with -g
absent  code-review-graph — code-review-graph not found on PATH
WARN   configuration — AGENTS.md has no "## Agent skills" section — run /setup-matt-pocock-skills
FAIL   instructions — expected block missing: router
FAIL   instructions — expected block missing: config-language-rule
FAIL   instructions — expected block missing: hooks-fallback
FAIL   instructions — expected block missing: workflow
FAIL   instructions — expected block missing: agents-import
WARN   config — .maestro/config.yaml has no agents block: run setup
WARN   config — .maestro/config.yaml: not read: is not valid UTF-8
```

Exit code: 1

Files: unchanged (44 files, same bytes and modification times). Config: 84 bytes, sha256 5ccaf56025d6039e.

Result: **PASS**

### LR-10 — `config sync`

Contract: ADR 0035: the writer does not write it.

Commands:

```bash
cd $P/p087
node $REPO/dist/cli.js config sync
```

Standard output: empty (0 bytes)

Standard error (51 bytes):

```text
.maestro/config.yaml: not read: is not valid UTF-8
```

Exit code: 1

Files: unchanged (44 files, same bytes and modification times). Config: 84 bytes, sha256 5ccaf56025d6039e.

Result: **PASS**

### LR-11 — `setup`

Contract: ADR 0035: "Any other file is left byte for byte by this command and by the backfill of `setup`", and `setup` reads the docs root from what it decodes.

Commands:

```bash
cd $P/p087
echo '{"approved": true}' | unshare -rn node $REPO/dist/cli.js setup --target claude-code --alias tester
```

Standard output (1855 bytes):

```text
18 hooks installed in .claude/settings.json; alias tester (to change it, edit .maestro/state/user.yaml); .maestro/config.yaml: not read: is not valid UTF-8; agent maestro not projected: agents.maestro.enabled must be true or false; agent executor not projected: agents.executor.enabled must be true or false; agent antagonist not projected: agents.antagonist.enabled must be true or false; the installer exited with code 1 while enumerating: no set was installed; Python bridge: code-review-graph is absent and uv isn't available to create the local copy; next: run /setup-matt-pocock-skills in your agent; run 6633fa7738602dba801e41b259edaf07
  code-review-graph-stop — event Stop, in .claude/settings.json
  code-review-graph-update — event PostToolUse, in .claude/settings.json
  graph-hint — event PreToolUse, in .claude/settings.json
  guard-approval-gate — event PreToolUse, in .claude/settings.json
  guard-delegation-plan — event PreToolUse, in .claude/settings.json
  guard-destructive — event PreToolUse, in .claude/settings.json
  guard-docs-layout — event PreToolUse, in .claude/settings.json
  guard-fresh-session — event PreToolUse, in .claude/settings.json
  guard-pr-draft — event PreToolUse, in .claude/settings.json
  guard-push — event PreToolUse, in .claude/settings.json
  guard-secrets — event PreToolUse, in .claude/settings.json
  guard-ticket-branch — event PreToolUse, in .claude/settings.json
  maestro-context-session — event SessionStart, in .claude/settings.json
  protect-authorship — event PreToolUse, in .claude/settings.json
  record-fresh-session — event SubagentStart, in .claude/settings.json
  skills-project-session — event SessionStart, in .claude/settings.json
  skills-project — event PostToolUse, in .claude/settings.json
  stop-logbook — event Stop, in .claude/settings.json
```

Standard error: empty (0 bytes)

Exit code: 0

Files: changed: .claude/settings.json. added: 57 entries, first: .agents/, .agents/skills/, .agents/skills/maestro-extension-creator/, .agents/skills/maestro-extension-creator/SKILL.md, .claude/skills/, .claude/skills/delegate/, .claude/skills/delegate/SKILL.md, .claude/skills/delegate/workflow-rules.md, .claude/skills/maestro-extension-creator/, .claude/skills/maestro-extension-creator/SKILL.md, .claude/skills/ticket-analyze/, .claude/skills/ticket-analyze/SKILL.md. Config before: 84 bytes, sha256 5ccaf56025d6039e; after: 84 bytes, sha256 5ccaf56025d6039e.

Result: **PASS**

## Appendix: the default config

The config `setup` writes on Linux, taken from the build; used where a case says "the default config".

```yaml
# Reply follows the conversation's language. A generated document uses "default", except paths listed in "exceptions".
language:
  default: en_US
  exceptions: []
# Project stack metadata. Describe the current project stack here.
project:
  prog_lang: ""
  runtime: ""
  package_manager: ""
  framework: ""
  test_framework: ""
  documentation_style: ""
# Machine/environment profile. "os" is auto-detected; the rest can be filled by asking the agent to interview you.
system:
  os: linux
  distro: ""
  ram_gb: null
  cpu: ""
  gpu: ""
  baremetal: null
  container: null
# Controls what this project ignores in git. "default" applies to any group without an explicit "ignored".
git:
  default: ignored
  groups:
    common_rules_config:
      description: config.yaml itself — shared across the team by default
      paths:
        - .maestro/config.yaml
      ignored: false
    common_rules_state:
      description: maestro operational state (install.json, extensions.json, quarantine/)
      paths:
        - .maestro/install.json
        - .maestro/extensions.json
        - .maestro/quarantine/
      ignored: true
    installed_skills:
      description: Skills installed for agents — reinstallable, like dependencies
      paths:
        - .claude/skills/
        - .agents/skills/
      ignored: true
    code_review_graph:
      description: code-review-graph analysis output — path not yet inspected in this
        project
      paths: []
      ignored: true
maestro:
  identity:
    name:
      value: maestro
      mode: required
    description:
      value: .maestro/subagents/maestro/description.md
      mode: suggested
  cognition:
    context_budget:
      value: 0.7
      mode: suggested
    reasoning_effort:
      value: medium
      mode: suggested
  instruction:
    behavior:
      value: .maestro/subagents/maestro/behavior.md
      mode: suggested
    additional_behavior:
      value: ""
      mode: suggested
  capability:
    skills:
      value: []
      mode: suggested
    mcp_servers:
      value: []
      mode: suggested
  subagents: []
# Agent definitions "setup" writes to .claude/agents/. A definition edited by hand there is kept.
agents:
  maestro:
    description: Orchestrates the workflow, talks to the human, delegates and decides
    model: inherit
    tools:
      - Agent(executor, antagonist)
      - AskUserQuestion
      - Read
      - Edit
      - Write
      - Bash
      - Grep
      - Glob
      - Skill
    enabled: true
  executor:
    description: Implements the task of a briefing, only within the declared scope
    model: sonnet
    tools:
      - Read
      - Edit
      - Write
      - Bash
      - Grep
      - Glob
    enabled: true
  antagonist:
    description: Validates the artifact against the briefing's criteria and returns
      the verdict
    model: sonnet
    tools:
      - Read
      - Grep
      - Glob
      - Bash
    enabled: true
# Ticket workflow settings. "mode" is full or local; "split_prs" allows several sequential PRs per ticket.
workflow:
  enabled: false
  mode: local
  ticket:
    pattern: ^[A-Z][A-Z0-9]*(-[A-Z0-9]+)*-[0-9]+$
    branch_prefix: feat/
    split_prs: false
  docs:
    root: docs
    adr: docs/adr
  antagonist:
    mandatory: true
  test_lint:
    forbidden_patterns:
      - (?<![\w-])id-test(?![\w-])
    paths:
      - tests/**
      - test/**
      - "**/*.test.*"
      - "**/*.spec.*"
```
