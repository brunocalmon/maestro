---
ticket: CLAUDE-KIT-001
mode: full
status: ACCEPTED
updated: 2026-12-09
---

# ADR 0027 — `maestro ticket` starts a ticket, keeps a progress cache and prints the Wayfinder

## Status

ACCEPTED on 2026-12-09, by the human, at the Phase 7 gate ("accepts everything as written").
Records the human's decisions Q59, Q60, Q61 and Q62 of
[QUESTIONS.md](../tickets/CLAUDE-KIT-001/QUESTIONS.md); Q20 and Q21 stand. Closes
FIND-INT-018 once delivered (see
[FINDINGS.md](../tickets/CLAUDE-KIT-001/FINDINGS.md), table row FIND-INT-018 and the
FOLLOW-UP "structured progress index").

## Context

Three things are still done by the agent re-reading prose:

- **Starting a ticket.** Step 5 of the skill `ticket-init` copies
  `docs/_template/` by hand, edits the `INDEX.md` front matter and removes the
  ADR example. Each step is text the agent can skip or do differently.
- **Progress.** The roadmap (phases by categories, `done`, `in-progress`,
  `pending`) is rebuilt on every render by re-reading `LOGBOOK.md`, `AUDIT.md`
  and `OVERVIEW.md` and inferring the state. That costs tokens each time and a
  wrong inference gives a wrong chart (FOLLOW-UP, moved to Phase 7 by Q21).
- **Surfacing the Wayfinder and the next-session prompt.** FIND-INT-018 asks
  that the tool itself always print them, not an orchestrating chat that must
  remember. Phase 4 delivered instructions only (Q20); Phase 7 delivers the
  tool output.

Hard constraint from the FOLLOW-UP: the progress file is a cache, never a second
source of truth. `LOGBOOK.md` stays authoritative; if the two disagree the tool
warns, the LOGBOOK wins and nothing is hidden.

## Options evaluated

Each decision was a question to the human; A is the recommendation the human
chose, B the alternative.

- **Q62, what `ticket init` does.**
  - **A (chosen)**: it only copies the template (without the ADR example),
    records the mode, creates the empty `PROGRESS.yaml` and `NEXT-SESSION.md`;
    it runs in the worktree that `task open` made. Pros: one job, the order
    `task open` then `ticket init` is already the one in `ticket-init`, it is
    testable without git side effects / cons: two commands to remember.
  - **B (rejected)**: one command that also calls `task open`. Pros: one call /
    cons: it mixes the long `verify` and the worktree creation of ADR 0025 with
    a file copy, so a failed copy is entangled with a created worktree and
    branch; the `.env` check and the grilling sit between the two in the skill.
  - **Amendment (FIND-INT-066, human choice A on 2026-12-09)**: a ticket folder
    that predates the command has no `PROGRESS.yaml` and `init` refuses it, so
    `init --adopt` completes an existing folder (see "`maestro ticket init
    --ticket <id> --adopt`" below). Still one job, still no git side effect.
- **Q60, who writes `PROGRESS.yaml`.**
  - **A (chosen)**: only the tool, by `ticket progress set`. Pros: the format
    cannot drift by hand, `ticket check` can validate it strictly / cons: the
    agent must run a command for each change, and can forget.
  - **B (rejected)**: the agent edits by hand. Pros: no command / cons: every
    hand edit is a chance for a wrong shape that the next reader has to guess
    around, which is the cost the file was meant to remove.
- **Q59, where `ticket status` takes its data from.**
  - **A (chosen)**: facts the tool can check (ticket and mode from `INDEX.md`;
    branch, worktree, clean tree from git; phase states from `PROGRESS.yaml`)
    and the prompt copied from a delimited block of `NEXT-SESSION.md`; a missing
    datum is `unknown`, naming the file. Pros: nothing is inferred or invented /
    cons: the prompt is only as fresh as the last time the agent wrote it.
  - **B (rejected)**: free-text `done`, `now`, `next` fields in `PROGRESS.yaml`.
    Pros: simple to print / cons: that is prose in a cache, it goes stale
    silently and it is a second source of truth.
- **Q61, what `ticket check` verifies.**
  - **A (chosen)**: structure (FAIL), coherence with git (WARN) and drift against
    `LOGBOOK.md` by a mention of the phase in a dated entry (WARN, the LOGBOOK
    wins). Pros: the drift rule of the FOLLOW-UP is met by the narrowest
    mechanical rule / cons: a false WARN is possible, hence not a FAIL.
  - **B (rejected)**: structure and format only. Pros: no false alarm / cons: a
    cache that nothing compares with the LOGBOOK can lie without anyone knowing.

## Decision

`maestro ticket` has four subcommands, `init`, `progress set`, `status` and
`check`; `PROGRESS.yaml` is written only by `ticket progress set`, is a cache of
`LOGBOOK.md`, and `ticket status` prints the Wayfinder block and the next-session
prompt from it, from `INDEX.md`, from git and from the delimited block of
`NEXT-SESSION.md`, never inferring a datum.

## Consequences / trade-offs

- **Gained:** a ticket starts the same way every time; the Wayfinder and the
  prompt come from a command (closes FIND-INT-018); the progress state is read
  from a small file instead of being inferred from prose; the cache is checked
  against the LOGBOOK on demand.
- **Paid:** one more command family to keep; the agent still has to call
  `ticket progress set` and write the prompt block (see Known limits).

### What this does not change

- `maestro task open|close` keep exactly their steps and exit codes (ADR 0025).
  `ticket init` does not call them and `ticket status` does not run `verify`.
- The grilling stays with the maestro and the human; no command asks questions.
- The `.env` check stays with the agent (skill `ticket-init`).
- `LOGBOOK.md` is still written by the maestro by hand; no command writes it.
- ADR statuses are still synchronised by the maestro in four places (ADR 0020).

### Conventions shared by the four subcommands

- Output and exit codes follow `maestro task` (ADR 0025): steps print
  `OK <id> <what>`, `FAIL <id> <why>` or `WARN <id> <why>` (`src/task/shell.ts`
  has `ok` and `fail`; a `warn` of the same shape is new). Exit 0 success, 1 a
  refusal or a FAIL, 2 a usage error (unknown or missing flag, a flag without a
  value, a bad value, an unknown subcommand). Strict parsing, as in `task`.
- The docs root is `workflow.docs.root` (default `docs`); the ticket pattern is
  `workflow.ticket.pattern`; the branch prefix is `workflow.ticket.branch_prefix`
  (all read as `src/config/workflow.ts` does; defaults in
  `resources/skills/delegate/workflow-rules.md`). `<docs-root>/<id>` is
  `<docs-root>` resolved from the root of the current git working tree
  (`git rev-parse --show-toplevel`), so the commands work from any subfolder
  of the worktree.
- `PROGRESS.yaml`, `NEXT-SESSION.md`, `INDEX.md` and `LOGBOOK.md` are the files
  of `<docs-root>/<id>/`.

### How the ticket id is found when `--ticket` is absent

(`status`, `check` and `progress set`; `init` always needs `--ticket`.)

1. `--ticket <id>` if given. It must match `workflow.ticket.pattern`
   (otherwise exit 2) and `<docs-root>/<id>/` must exist (otherwise exit 1, and
   the message says to run `maestro ticket init`).
2. Else the current branch, when it starts with `workflow.ticket.branch_prefix`
   and the rest matches `workflow.ticket.pattern` exactly, and
   `<docs-root>/<rest>/` exists. The match is case-sensitive.
3. Else the single directory under `<docs-root>` whose name matches
   `workflow.ticket.pattern` and that holds an `INDEX.md`. `_template`, `adr`
   and the like do not match the pattern.
4. Else exit 2 with a message that lists the candidates (none, or more than one)
   and says to pass `--ticket <id>`. Nothing is guessed among several. A detached
   HEAD skips step 2.

### `maestro ticket init --ticket <id> --mode full|local`

Run in the worktree that `task open` created. Steps (stop at the first FAIL,
nothing is written before every refusal below was checked):

- **I1** `--ticket` and `--mode` given, `--mode` is `full` or `local`, `<id>`
  matches `workflow.ticket.pattern` (else exit 2).
- **I2** the template folder is `docs/_template/` (always there, whatever the
  docs root; spec tree in `docs/workflow/spec.md`) and exists. If missing: `FAIL I2 template not found at docs/_template/; run
  maestro setup`.
- **I3** `<docs-root>/<id>/` does not exist (a file, folder or dangling symlink
  counts as existing). If it exists: `FAIL I3 <docs-root>/<id>/ already exists;
  nothing was changed`. Nothing is overwritten, merged or reused.
- **I4** copy `docs/_template/` to `<docs-root>/<id>/` recursively, except the
  file `adr/0001-decision-template.md` (the ADR example). `adr/000-index.md` and
  `delegations/` are copied. The copy goes to a sibling temporary folder
  `<docs-root>/.<id>.init-<pid>` first and is renamed to `<docs-root>/<id>/` at
  the end, so a failure leaves no half-made ticket folder (the temporary folder
  is removed on failure).
- **I5** in `<docs-root>/<id>/INDEX.md`, set in the front matter the lines
  `ticket: <id>`, `mode: <mode>`, `status: DRAFT`, `updated: <today, YYYY-MM-DD,
  local date>`; each of the four lines is replaced whole (the template's trailing
  comments go), the rest of the file is untouched. A front matter missing one of
  the four keys, or missing altogether, is `FAIL I5 INDEX.md of the template has
  no <key> line` and the folder is not created. Placeholders in the body are not
  touched (the maestro fills them).
- **I6** create `<docs-root>/<id>/PROGRESS.yaml` (the empty file, below) and
  `<docs-root>/<id>/NEXT-SESSION.md` (below).
- **I7** print `OK I7 created <docs-root>/<id>/` and the line `next: fill the
  placeholders of INDEX.md, then run maestro ticket status`.

### `maestro ticket init --ticket <id> --adopt`

For a ticket folder that predates the tool. `--adopt` is a switch (no value);
`--mode` is refused (exit 2, the mode is read from `INDEX.md`), `--ticket` is
required, and any unknown flag, repeated flag or stray value is exit 2. Steps
(stop at the first FAIL; every check runs before any write):

- **A1** `<docs-root>/<id>/` exists and is a folder of its own (not a file, not a
  symlink). Else `FAIL A1 ...`, exit 1, saying to run `init` without `--adopt`.
- **A2** `INDEX.md` exists with front matter `ticket: <id>` and `mode: full` or
  `local`. Else `FAIL A2` naming what is missing or wrong. `INDEX.md` is never edited.
- **A3** `PROGRESS.yaml`: missing, it will be created empty (same text as `init`);
  present, it is left untouched and not validated (`check` does that).
- **A4** `NEXT-SESSION.md`: missing, it will be created as `init` does, with the
  mode of `INDEX.md`; present with both markers, left untouched; present with
  neither, an empty delimited block is appended at the end and nothing else
  changes; present with only one marker, `FAIL A4` (ambiguous, nothing changed);
  present with both markers that are not exactly one begin before one end,
  `WARN A4` (exit stays 0, the file is left untouched, and `check` T4 will fail);
  a symlink, even a dangling one, `FAIL A4` (nothing changed).
- **A5** the writes: each file goes to a temporary sibling and is renamed, and
  only that temporary file is removed on an error. With nothing missing it prints
  `OK A5 nothing to adopt: nothing was written`, exit 0.

Nothing is overwritten or deleted; git, `LOGBOOK.md` and every other file are
untouched. The output ends with `next: run maestro ticket progress set for each
phase, then fill the block of <docs-root>/<id>/NEXT-SESSION.md`.

Files created by I6:

```yaml
# Cache of LOGBOOK.md. Written only by `maestro ticket progress set`; never edit by hand.
ticket: CLAUDE-KIT-001
updated: 2026-12-09
entries: []
```

```markdown
---
ticket: CLAUDE-KIT-001
mode: full
updated: 2026-12-09
---

# Next session — CLAUDE-KIT-001

The maestro writes the prompt for the next session between the two markers
below, as plain text, and replaces the whole block each time. `maestro ticket
status` copies it verbatim.

<!-- maestro:next-session:begin -->
<!-- maestro:next-session:end -->
```

The delimiters are exactly the two lines `<!-- maestro:next-session:begin -->`
and `<!-- maestro:next-session:end -->`, each alone on its line (leading and
trailing spaces tolerated), the begin line before the end line, each exactly
once in the file. The block is what lies between them.

### `maestro ticket progress set --phase <n> --category <name> --status <pending|in-progress|done> [--ticket <id>]`

The only writer of `PROGRESS.yaml`. Input rules:

- `--phase` is a non-negative integer in decimal, at most 999999 (`^(0|[1-9][0-9]{0,5})$`); the reader of `PROGRESS.yaml` accepts the same range, so what the writer prints always reads back.
- `--category` matches `^[a-z][a-z0-9-]{0,39}$`.
- `--status` is one of `pending`, `in-progress`, `done`.

Format of the file (complete example):

```yaml
# Cache of LOGBOOK.md. Written only by `maestro ticket progress set`; never edit by hand.
ticket: CLAUDE-KIT-001
updated: 2026-12-09
entries:
  - phase: 6
    category: documentation
    status: done
  - phase: 6
    category: implementation
    status: done
  - phase: 7
    category: documentation
    status: in-progress
  - phase: 7
    category: implementation
    status: pending
```

- Top-level keys, in this order: the comment line, `ticket`, `updated`,
  `entries`. `entries` is `[]` when empty, else a block list.
- Each entry has exactly the keys `phase` (a YAML integer), `category` (a plain
  scalar) and `status` (a plain scalar), in this order, indented two spaces
  with `- ` for the first key and four spaces for the others. No quotes, no
  other key, no other comment, two-space indentation, LF line endings, one
  trailing newline. (A subset of YAML; the tool writes it by string building
  and reads it with its own strict reader, so the reader does not depend on a
  general YAML parser's tolerance.)
- Ordering: by `phase` ascending (numeric), then by `category` ascending
  (byte order). The key of an entry is the pair (`phase`, `category`): no
  duplicate pair.
- `set` on an existing pair replaces that entry's `status` (the entry keeps its
  place in the order); on a new pair it inserts the entry in order. Any status
  to any status is allowed, there is no transition rule.
- `updated` is set to today's local date, `YYYY-MM-DD`, on every successful
  write, also when the status did not change (so a write is always visible).
- `ticket` must equal the resolved id.

Steps (stop at the first FAIL):

- **P1** flags valid (else exit 2), ticket resolved (see above).
- **P2** `<docs-root>/<id>/PROGRESS.yaml` exists and is valid (the rules of
  `ticket check` step T3). If missing: `FAIL P2 PROGRESS.yaml missing; run
  maestro ticket init`. The command never creates the file and never repairs an
  invalid one: it says what is wrong and writes nothing.
- **P3** write atomically: the full new content goes to a temporary file in the
  same folder, `PROGRESS.yaml.tmp-<pid>`, is flushed to disk, then renamed over
  `PROGRESS.yaml`; if any step fails the temporary file is removed and the old
  file is intact. No lock: two concurrent writers are not supported (the later
  rename wins; see Known limits).
- **P4** print `OK P4 phase <n> <category> <status>` (and `OK P4 phase <n>
  <category> unchanged` when the status was already that one).

### `maestro ticket status [--ticket <id>]`

Read only: it writes nothing, runs no `verify`, makes no network call, exit 0
whenever the ticket resolved (an unresolvable id is exit 2, as above). It never
infers: a datum it cannot read is printed as `unknown (<file>: <why>)`.

Sources:

- `Ticket`, `Mode`, `Status`: the `ticket`, `mode` and `status` lines of the
  front matter of `<docs-root>/<id>/INDEX.md`.
- `Branch`: `git symbolic-ref -q --short HEAD`; detached HEAD is `unknown (git:
  detached HEAD)`.
- `Worktree`: `git rev-parse --show-toplevel`, followed by `(linked)` when
  `git rev-parse --git-dir` differs from `git rev-parse --git-common-dir`, else
  `(primary)`.
- `Clean tree`: `yes` when `git status --porcelain` prints nothing, else `no (N
  changed)` with N the number of lines.
- Phase states: derived from `PROGRESS.yaml`. The state of a phase is `done`
  when all its entries are `done`; `pending` when all its entries are
  `pending`; `in-progress` otherwise (any `in-progress`, or a mix of `done`
  and `pending`). Then `Done` lists the phases in state `done`, `Now` the
  phases in state `in-progress` with their entries, `Next` the lowest-numbered
  phase in state `pending` (one phase). An empty list prints `none` (a known
  empty value, not `unknown`).
- The prompt: the lines between the two delimiters of `NEXT-SESSION.md`, copied
  verbatim, without the leading and trailing blank lines. An empty block prints
  `unknown (docs/<id>/NEXT-SESSION.md: the block is empty)`; a missing file or
  missing or duplicated delimiters print the same form with the reason.

Complete example (`<docs-root>` = `docs`):

```text
Wayfinder - CLAUDE-KIT-001
Ticket:     CLAUDE-KIT-001
Mode:       full
Status:     IMPLEMENTING
Branch:     feat/claude-kit-phase7
Worktree:   /home/bcalmon/Projects/maestro-wt-phase7 (linked)
Clean tree: yes

Done: phase 5, phase 6
Now:  phase 7 (documentation: in-progress, implementation: pending)
Next: phase 8

Next-session prompt (docs/tickets/CLAUDE-KIT-001/NEXT-SESSION.md):
Read docs/tickets/CLAUDE-KIT-001/INDEX.md and LOGBOOK.md, then continue Phase 7 at
the item "ticket check". Do not start Phase 8 before the human accepts ADR 0027.
```

With a missing `PROGRESS.yaml` the three phase lines are:

```text
Done: unknown (docs/tickets/CLAUDE-KIT-001/PROGRESS.yaml: file missing)
Now:  unknown (docs/tickets/CLAUDE-KIT-001/PROGRESS.yaml: file missing)
Next: unknown (docs/tickets/CLAUDE-KIT-001/PROGRESS.yaml: file missing)
```

Line shapes, for the tests: the header line `Wayfinder - <id>`; then the six
fact lines `Ticket:`, `Mode:`, `Status:`, `Branch:`, `Worktree:`, `Clean tree:`
with the label padded to 12 characters; a blank line; `Done:`, `Now:`, `Next:`
(label padded to 6 characters); a blank line; `Next-session prompt (<path>):`
followed by the block, or by the `unknown (...)` line.

### `maestro ticket check [--ticket <id>]`

Runs every step (it does not stop at the first FAIL, since the steps are
independent reads). A step whose input failed in an earlier step prints `WARN
<id> not checked: <why>`. At the end a line `check: <a> OK, <b> WARN, <c> FAIL`.
Exit 0 with no FAIL (WARNs do not change it), 1 with at least one FAIL, 2 on a
usage error. Read only.

Structure, FAIL:

- **T1** `INDEX.md` has a front matter whose `ticket` equals the resolved id
  (which matches the pattern) and whose `mode` is `full` or `local`. A file that
  exists but cannot be read, a front matter with CRLF line endings and a front
  matter that repeats a key are `FAIL T1`.
- **T2** the files `INDEX.md`, `LOGBOOK.md`, `PROGRESS.yaml` and
  `NEXT-SESSION.md` exist in `<docs-root>/<id>/` as regular readable files (a
  directory in their place is `FAIL T2`, "not a readable file"). (Only the files the tool
  reads; the other template pages are not required. See open points.)
- **T3** `PROGRESS.yaml` is valid: it parses with the strict reader of
  `progress set`; the keys are exactly `ticket`, `updated`, `entries`; `ticket`
  equals the resolved id; `updated` is a date `YYYY-MM-DD`; each entry has
  exactly `phase`, `category`, `status` with the formats above; no duplicate
  (`phase`, `category`); the entries are in the order described above. The
  order is checked so that a hand edit shows.
- **T4** `NEXT-SESSION.md` holds the two delimiters, each once, begin before end.
  An empty block is OK (it is what `init` creates).

Coherence with git, WARN:

- **G1** HEAD is on a named branch that exists (`git rev-parse --verify
  refs/heads/<branch>`).
- **G2** the working tree of this check is a registered worktree that is not
  `prunable` in `git worktree list --porcelain`.
- **G3** for each phase `n` in state `done`: no local branch whose name matches
  `(^|[/-])phase-?<n>($|[/-])` (case-insensitive) is unmerged into the default
  branch (`git branch --no-merged <default>`; the default branch is the one
  `origin/HEAD` points to, else `main`). `WARN G3 phase <n> is done but branch
  <name> is not merged into <default>`.

Drift against `LOGBOOK.md`, WARN (the LOGBOOK wins):

- **L1** each phase `n` in state `done` needs at least one dated entry of
  `LOGBOOK.md` that mentions it. Exact rule: an entry starts at a line matching
  `^## [0-9]{4}-[0-9]{2}-[0-9]{2}` (so a heading with a date, with or without a
  time) and ends before the next line starting with `## `, or at the end of
  the file. It mentions phase `n` when its text (heading and body) matches the
  case-insensitive regular expression `\bphase[ -]?<n>\b`, with `<n>` the
  decimal number. Phase 1 matches `Phase 1` and `phase-1` but not `Phase 10`;
  it does match `Phase 1.5` (the `.` is a word boundary; see Known limits). The
  template placeholder heading (`## <YYYY-MM-DD ...>`) has no digits, so it
  does not start an entry. One `WARN L1` line per phase without a match:
  `WARN L1 phase <n> is done in PROGRESS.yaml but LOGBOOK.md has no dated entry
  that mentions it; the LOGBOOK wins`. If all match: `OK L1`.

Example (exit 1 because of T4):

```text
OK T1 INDEX.md: ticket CLAUDE-KIT-001, mode full
OK T2 required files exist
OK T3 PROGRESS.yaml valid, 4 entries
FAIL T4 NEXT-SESSION.md has no maestro:next-session:end marker
OK G1 branch feat/claude-kit-phase7 exists
OK G2 worktree is registered
WARN G3 phase 6 is done but branch feat/claude-kit-phase6 is not merged into main
WARN L1 phase 6 is done in PROGRESS.yaml but LOGBOOK.md has no dated entry that mentions it; the LOGBOOK wins
check: 4 OK, 2 WARN, 1 FAIL
```

### Diagrams

The steps of `ticket check`:

```mermaid
flowchart TD
  R["Resolve the ticket id"] -- "cannot resolve" --> U["Exit 2: pass --ticket"]
  R --> T1["T1: INDEX.md ticket and mode valid"]
  T1 --> T2["T2: required files exist"]
  T2 --> T3["T3: PROGRESS.yaml valid"]
  T3 --> T4["T4: NEXT-SESSION.md has the delimited block"]
  T4 --> G1["G1: branch exists"]
  G1 --> G2["G2: worktree registered"]
  G2 --> G3["G3: a done phase has no open branch"]
  G3 --> L1["L1: a done phase is mentioned in a dated LOGBOOK entry"]
  T1 -- FAIL --> E1["Exit 1 at the end"]
  T2 -- FAIL --> E1
  T3 -- FAIL --> E1
  T4 -- FAIL --> E1
  G1 -- WARN --> W["WARN only: exit 0 if no FAIL"]
  G2 -- WARN --> W
  G3 -- WARN --> W
  L1 -- WARN --> W
```

Data flow:

```mermaid
flowchart LR
  A["Agent: writes entries by hand"] --> LB["LOGBOOK.md: authoritative"]
  A -- "ticket progress set" --> PY["PROGRESS.yaml: cache"]
  A -- "writes the prompt block" --> NS["NEXT-SESSION.md: the prompt"]
  IX["INDEX.md: ticket, mode, status"] --> ST["ticket status"]
  PY --> ST
  NS --> ST
  GIT["git: branch, worktree, clean tree"] --> ST
  ST --> OUT["Wayfinder block and prompt: read only"]
  LB -- "dated entry mentions the phase" --> CK["ticket check"]
  PY --> CK
  GIT --> CK
  IX --> CK
  NS --> CK
  CK -- "WARN: the LOGBOOK wins" --> A
```

### Known limits, paid by this decision

- The L1 rule is a text match: a false WARN is possible (an entry that treats
  the phase without the word `Phase <n>`, or `Phase 1.5` matching phase 1), and
  a false OK is possible (an entry that mentions the phase without recording it
  done). It is a WARN, not a FAIL, for that reason. The LOGBOOK wins either way.
- The tool cannot force the agent to call `ticket progress set`, to write the
  prompt block, or to run `ticket check`; a skipped call leaves the cache stale
  or the prompt old, and `status` prints it as it is. Only `check` can notice
  some of it, and only the drift in one direction (a phase `done` with no
  LOGBOOK mention); it does not notice a phase done in the LOGBOOK but `pending`
  in the cache.
- The cache can lag behind the LOGBOOK; `status` shows the cache.
- Phase states are derived from entries only; a phase with no entry is not
  listed. `Next` is the lowest `pending` phase, not a plan.
- G3 maps a phase to a branch by its name (`phase<n>`); a branch named
  otherwise is not seen.
- No lock: two writers at once of `PROGRESS.yaml` can lose one write (the
  atomic rename never leaves a half file).
- With a branch named in another case or form than `<prefix><id>` (for example
  `feat/claude-kit-phase7`, lowercase, as in this repository), rule 2 of the id
  resolution does not match; rule 3 finds the single ticket folder, and with
  several folders `--ticket` is required.
- `status` reports git facts at the time of the call; it does not fetch.

### Open points for the human

**Answered by the human on 2026-12-09 ("Sim"): all seven points are taken as recommended below.**

Not decided in Q59 to Q62; each has a recommendation, taken as the design above
unless the human says otherwise.

1. **Which branch and worktree `check` cites (G1, G2).** The questions say
   "branch and worktree cited exist" without saying where they are cited.
   Recommendation: the current ones only, as above; no new `branch:` or
   `worktree:` field in `INDEX.md`. Alternative: add optional front matter
   fields and check those.
2. **How a phase maps to a branch (G3).** Recommendation: by the name rule
   above. Alternative: a `branch` field in the entries of `PROGRESS.yaml`.
3. **Required files of `check` T2.** Recommendation: the four the tool reads.
   Alternative: all the pages of the template.
4. **Derived phase states and `Next`.** Recommendation: as above (all `done` is
   `done`, all `pending` is `pending`, otherwise `in-progress`; `Next` is the
   lowest `pending` phase). Alternative: list every `pending` phase.
5. **An unresolvable ticket id is exit 2 for `status`**, although Q59 says exit
   0. Recommendation: exit 2, since there is nothing to print; every other
   missing datum is exit 0 with `unknown`.
6. **`updated` in `PROGRESS.yaml`.** Not in the questions. Recommendation: keep
   it (it shows when the cache was last written); it costs a diff line per write.
7. **The skills.** `ticket-init` and `ticket-verify` need new steps (call
   `ticket init`, `ticket progress set` when a phase closes, `ticket status` and
   `ticket check`). Q60 says so for `ticket-verify`; the wording is a Phase 7
   task, not part of this ADR.

## Implementation notes

Choices the executor of 092 made where this ADR was silent (see
`docs/tickets/CLAUDE-KIT-001/delegations/092-executor-result.md`); status stays PROPOSED.

1. Outside a git working tree every subcommand exits 2.
2. A repeated flag exits 2 (strict parsing).
3. `--ticket X` with no folder `<docs-root>/X/` is `FAIL R1 ... run maestro ticket init`, exit 1.
4. A folder without `INDEX.md` is not a candidate when the id is resolved by the single-folder rule.
5. The wording of the `OK` lines is the executor's; tests pin the line shapes of the ADR.
6. `docs/_template` is read from the git top-level, and `init` creates the docs root if it is missing.
7. In `status`, `Done` joins phases with ", " and several `Now` phases are joined with "; ".

`init --adopt` (brief 096), where the brief was silent:

8. The writes are a step of their own, `A5`, after the checks `A1` to `A4`, so a failure in any check leaves the folder byte-identical; all temporary files are written before any rename.
9. A symlink at `<docs-root>/<id>` is refused even when it points to a folder (A1); an existing `PROGRESS.yaml` or `NEXT-SESSION.md` counts as present whatever it holds, except that an unreadable `NEXT-SESSION.md` (not a file) is `FAIL A4`.
10. Markers are counted as `status` reads them (a line equal to the marker after trimming); one of each, in any number or order, is "both markers" and left to `check` (T4).
11. The appended block is preceded by one newline, plus a second when the file did not end with one; a missing `INDEX.md` key `mode` is `FAIL A2`.
12. The `next:` line is printed also when there was nothing to adopt.

Fixes of the antagonist 094 (brief 096b), where the brief was silent:

13. A phase is at most 999999 in the writer (`progress set` exits 2 with the reason) and in the reader (`check` T3, `status`); a larger one was printed as `1e+21` and could not be read back.
14. An id that matches the pattern is still refused when it is empty, `.`, `..` or has a `/` or `\`; this holds for every subcommand, whatever `workflow.ticket.pattern` allows.
15. `--help` and `-h` count only where a flag stands; as the value of a flag (`--mode --help`) they are a value, so the command exits 2.
16. A symlinked `PROGRESS.yaml` (`progress set`, `FAIL P2`) or `NEXT-SESSION.md` (`--adopt`, `FAIL A4`) is refused: replacing it would drop the link. `check` and `status` still read through a symlink to a file.
17. `status` says "not a readable file" for a path that exists but is no readable regular file, and "file missing" only when it is absent; `T1` on such an `INDEX.md` is a FAIL, not "not checked".
18. A duplicate front matter key is `FAIL T1` / `FAIL A2` (the reader takes the last, `setFrontMatter` edits the first); CRLF line endings are named as such.
19. `--adopt` renames the files one after the other and does not roll back: when a later rename fails, `FAIL A5` names the files already written and the ones not; "nothing was changed" is printed only when that is true.
20. Messages of `T1` and `A2` for a front matter problem now read `INDEX.md: <reason>` (was `INDEX.md has no front matter`); the reason text for a missing front matter is unchanged.

Fixes of the re-check 097 (brief 096c), where the brief was silent:

21. `readText` returns null unless the path is a regular file (`statSync`, a symlink to a file counts); a FIFO, device or directory is never opened, so `check`, `status`, `init --adopt` and `progress set` cannot hang on one. Every caller reports `not a readable file` (`progress set`: `FAIL P2 <file> is not a readable file; nothing was written`).
22. The front matter reader keeps its keys in a null-prototype object and tests duplicates with `Object.hasOwn`, so `constructor`, `toString`, `__proto__` and the like are ordinary keys.
23. A front matter that opens with `---` and closes with `---\r` is reported as CRLF, not as "no front matter".
24. Parallel `progress set` was a silent lost update (6 parallel calls all exited 0 and only 2 phases survived). `progress set` now takes the lock `<docs-root>/<id>/PROGRESS.yaml.lock` (created with `wx`, holding the pid) in step `P1`, holds it across read and write, and removes it at the end. It does not wait: a loser exits 1 with `FAIL P1 another maestro ticket progress set is writing <file> (lock <file>.lock); nothing was written; run it again`, and writes nothing.
25. A stale lock is cleared by the tool, once, on the next call: when the pid in it no longer exists (`kill(pid, 0)` gives `ESRCH`), or when it holds no pid and is older than 10 seconds. A lock whose pid is alive is never removed, so a killed writer cannot block the ticket for ever. Limits: the pid check is local to one machine and one pid namespace, and a reused pid keeps a dead writer's lock alive (remove `PROGRESS.yaml.lock` by hand if its process is clearly gone).

## Validation criteria

- `maestro ticket init --ticket X --mode full` in a worktree with
  `docs/_template/` creates `<docs-root>/X/` without `adr/0001-decision-template.md`,
  with `ticket`, `mode`, `status: DRAFT` and `updated` set, an empty
  `PROGRESS.yaml` (`entries: []`) and a `NEXT-SESSION.md` with an empty
  delimited block.
- `init` refuses (nothing written, exit as above) an existing
  `<docs-root>/X/`, an id that does not match the pattern, a mode other than
  `full` or `local`, a missing `--ticket` or `--mode`, and a missing template
  (message says `maestro setup`).
- `init --adopt` on an existing folder creates only the missing `PROGRESS.yaml`
  and `NEXT-SESSION.md` (or appends an empty block to one without markers),
  leaves every other file and every present file byte for byte, refuses with
  nothing written a missing or non-folder target, an `INDEX.md` that is missing
  or has another ticket or a bad mode, and a `NEXT-SESSION.md` with one marker,
  refuses `--mode` with it (exit 2), and is idempotent (second run: nothing to
  adopt, exit 0).
- `progress set` writes the exact format above, replaces an existing
  (`phase`, `category`) entry, keeps the order, refuses an invalid or missing
  file, a bad phase, category or status, leaves the old file on a failed write.
- `status` prints the example format, prints `unknown (<file>: <why>)` for each
  missing datum, writes nothing, exits 0.
- `check` prints `OK`, `WARN` and `FAIL` steps as above, exits 0 with no FAIL,
  1 with a FAIL, 2 on usage; L1 follows the exact match rule.
- Without `--ticket`, the id is resolved as described, and an ambiguity exits 2
  with the candidates.
- Tests are written first (skill `tdd`) from this ADR and fail before the code.

## Contracts and payloads

Command line:

```text
maestro ticket init --ticket <id> --mode full|local
maestro ticket init --ticket <id> --adopt
maestro ticket progress set --phase <n> --category <name> --status pending|in-progress|done [--ticket <id>]
maestro ticket status [--ticket <id>]
maestro ticket check [--ticket <id>]
```

Persisted state: `PROGRESS.yaml` and `NEXT-SESSION.md` (formats and examples
above, under `init` and `progress set`), and the `INDEX.md` front matter lines
`ticket`, `mode`, `status`, `updated`. Output: the `status` example and the
`check` example above. Exit codes: 0, 1, 2 as above. No network, no event, no
new setting in `config.yaml`.
