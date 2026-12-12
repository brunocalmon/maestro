---
ticket: CLAUDE-KIT-001
mode: full
status: ACCEPTED
updated: 2026-12-12
---

# ADR 0028 — Structure of the docs wiki, produced and kept by the tool

## Status

ACCEPTED by the human on 2026-12-12 (Phase 8 gate). Proposed on 2026-12-09, after the design discussion of Phase 8, item 4.
Records the human's decisions Q63, Q64, Q65, Q66 and Q67 of
[QUESTIONS.md](../tickets/CLAUDE-KIT-001/QUESTIONS.md), all five taken as recommended.
Resolves FIND-INT-062 once delivered (see
[FINDINGS.md](../tickets/CLAUDE-KIT-001/FINDINGS.md), table row FIND-INT-062). Extends
ADR 0020 (the ADR location rule stays; only the place of `docs.adr`'s default
is stated here) and amends the ticket contract of ADR 0027. Q56 stands.

Amended on 2026-12-12, before acceptance, with the producers of the wiki kinds
and the commands `docs new` and `docs status` (Q72, FIND-INT-069). Origin:
[RFC: config, agents, skills, docs lifecycle](../rfcs/config-agents-skills-docs-lifecycle.md)
and the [discussion of its design rounds](../discussions/2026-12-12-design-rounds-config-agents-skills-docs.md).

## Context

The root of `docs/` does not define a structure. This repository today has:

- `docs/CLAUDE-KIT-001/` (a ticket), `docs/workflow/`, `docs/agents/` and
  `docs/adr/`, loose at the root, side by side;
- `findings/` (`internal/`, `external/`, `archived/`) at the repository root,
  outside `docs/`, although it is part of the wiki;
- no folder for RFCs, PRDs, brainstorms, discussions or issues;
- `docs/_template/` and `docs/README.md` at the root (see "Points left open").

The contract is two config keys, read by `src/config/workflow.ts`:
`workflow.docs.root` (default `docs`) and `workflow.docs.adr` (default
`docs/adr`, ADR 0020). A ticket is at `<docs.root>/<ticket>/`, so the guards
(`guard-delegation-plan`, `stop-logbook`, `guard-pr-draft`) and the commands
(`ticket check|init|status|progress set`, `task`) read the ticket straight
under the docs root. That is why a ticket sits among loose folders: the layout
follows the contract.

The human's requirement (FIND-INT-062, Q56): the root of `docs/` defines the
wiki structure, with one folder per kind of document and nothing loose, and the
same structure is the one that `maestro setup` creates. Q56 (2026-12-09), in the
human's words: "Exato, proxima fase, não vamos criar problemas, mas lembre isso
que eu to falando eu não quero que vc simplesmente pare e manualmente mova
coisas, isso tudo é determinisco e garantido pela ferramenta estamos construindo
e guards." So the structure is produced and kept by the tool and by guards, and
nothing is moved by hand.

## Options evaluated

Each decision was a question to the human; A is the recommendation the human
chose.

- **Q63, where tickets live.**
  - **A (chosen)**: `<docs.root>/tickets/<ticket>/`, one folder per kind at the
    root of `docs/`, nothing loose. Pros: the root lists kinds, not instances /
    cons: it changes the path read by every guard and command that touches a
    ticket.
  - Alternative (rejected): keep `<docs.root>/<ticket>/`. Pros: no change /
    cons: a ticket stays among the kind folders and the root is not a
    structure.
- **Q64, who produces and keeps the structure.**
  - **A (chosen)**: the tool: `maestro docs init`, `maestro docs migrate`, a
    guard, and a `ticket check` step. Never moved by hand (Q56). Pros: the
    structure is deterministic and checked / cons: four pieces to keep.
  - Alternative (rejected): a convention in the rules block and the skills only.
    Pros: nothing to maintain / cons: this is what FIND-INT-062 reports; text
    cannot refuse a wrong folder.
- **Q65, where `findings/` goes.**
  - **A (chosen)**: `docs/findings/{internal,external,archived}/`, same
    subdivision, moved by `docs migrate`; the paths cited in `FINDINGS.md`, ADRs
    and prompts are rewritten by the tool. Pros: one wiki root / cons: many cited
    paths change, hence the rewrite.
  - Alternative (rejected): `findings/` stays at the repository root. Pros: no
    move / cons: part of the wiki outside the wiki.
- **Q66, the set of kinds.**
  - **A (chosen)**: a fixed set created by `init`: `tickets`, `findings`, `adr`,
    `rfcs`, `prds`, `brainstorms`, `discussions`, `issues`, `workflow`,
    `agents`; each with a 3-line README (what it is, who writes it, format). The
    set is fixed in the product and the guard refuses a folder outside it; a new
    kind enters by ADR, not by config. `docs.adr` stays configurable. Pros: the
    guard has one list to check / cons: a legitimate new folder is refused until
    an ADR adds it.
  - Alternative (rejected): the set in `config.yaml`. Pros: each project adds
    kinds / cons: the guard then checks nothing the project cannot change
    itself.
- **Q67, how the old layout is handled and the scope.**
  - **A (chosen)**: one contract, no dual path: guards and commands read only the
    new layout; in the old layout `doctor` and `ticket check` give FAIL with the
    command `maestro docs migrate --dry-run`. Scope of Phase 8: everything (this
    ADR, `init`, `migrate`, the guard, the `ticket check` step and the migration
    of this repository by the tool) in one phase, with antagonist review. Pros:
    no code that guesses between two layouts / cons: a breaking change.
  - Alternative (rejected): read both layouts for a period. Pros: gentle for
    existing projects / cons: every reader gets two paths and two behaviours,
    each one a place to diverge.

## Decision

`maestro docs init` creates the fixed set of ten kinds under `<docs.root>` with a
3-line README each, `maestro docs migrate` moves an existing tree into it with
`git mv`, a guard refuses creating a folder at the root of `<docs.root>` that is
not one of the ten, and `ticket check` warns about a structure outside the
layout; tickets live in `<docs.root>/tickets/<ticket>/`, findings in
`<docs.root>/findings/`, guards and commands read only this layout, and in the
old layout `doctor` and `ticket check` give FAIL with `maestro docs migrate
--dry-run`.

### Producers of the wiki kinds (Q72)

Creating the folders gave no kind a producer (FIND-INT-069). Five kinds stayed
empty, so each one now has a producer, a moment and a check:

| Kind | Produced when | By | Verified by |
| --- | --- | --- | --- |
| brainstorm | at the end of a grilling or exploration session | the maestro | the `Records:` field of the `LOGBOOK.md` entry |
| discussion | a conversation with a decision that does not become an ADR | the maestro, from the conversation | the same field |
| rfc | any proposal that may become an ADR; `open`, `accepted` or `rejected` | the maestro with the human | WARN for an ADR without an origin RFC or discussion; WARN for an accepted RFC without an ADR |
| prd | during `ticket-init` of a new task | the human with the maestro | WARN when the `INDEX.md` of the ticket links none |
| issue | a finding with "new ticket: yes" | the maestro | no check (only stated, see "Enforced vs only stated") |

Each `LOGBOOK.md` entry carries `Records:` with the created paths or
`none: <reason>`. A hook cannot know that a discussion happened: no check can
find the brainstorm or discussion that was never written down. The checks can
only require that the field is filled and that the paths in it exist; a `none`
and its reason are judged by a person at the gate. The logbook is append-only,
so the last `Records:` line of an entry is the one judged; it takes paths,
`path#anchor` and Markdown links.

An ADR belongs to a ticket when the ticket's `adr/000-index.md` links it or its
front matter has `ticket:` with the id; the delivered ADR template has no front
matter, so the index is the usual way. An origin is a link or path to a file of
`rfcs/` or `discussions/` that exists, outside HTML comments and code fences;
a URL does not count as origin. Links written from the repository root
(`/docs/...` or `docs/...`) work in the index and as origins.
The optional key `workflow.docs.adr_origin_from` (a positive integer) is the
first ADR number that `K1` checks, for a project whose older ADRs have no origin;
absent, every ADR is checked, and an invalid value is a `WARN` and every ADR is
checked.

## Consequences / trade-offs

- **Gained:** the root of `docs/` lists kinds and nothing else; a project made
  by `setup` and this repository share one structure; a wrong folder is refused
  by a guard and a drift is reported by `ticket check`; the move of this
  repository is done by the tool, not by hand (Q56).
- **Paid:**
  - **Breaking change for existing projects.** Every project on the old layout
    gets FAIL from `doctor` and `ticket check` until it runs `docs migrate`.
    There is no dual path (Q67), so a project that does not migrate has working
    guards only for the new layout. The path read by `guard-delegation-plan`,
    `stop-logbook`, `guard-pr-draft`, `ticket check|init|status`, and `task`
    changes from `<docs.root>/<ticket>/` to `<docs.root>/tickets/<ticket>/`.
  - **Guard false positives.** A legitimate new folder at the docs root (for
    example `docs/runbooks/`) is refused, because the set is fixed in the
    product and a new kind needs an ADR. The refusal names the ten kinds. A
    folder inside a kind is never judged by the guard.
  - **The rewrite cannot tell prose that describes the old layout from a live
    reference.** `migrate` rewrites by the shape of a path, so a sentence that
    says "the old layout kept tickets in `docs/<ticket>/`" is rewritten like a
    link. The person reviews the diff of a migration (`git diff HEAD`) and
    restores such lines; the migration of this repository damaged this ADR in
    that way and the text was repaired by hand (finding C-3 of record 103).
  - A rewrite of cited paths can only touch what it can recognise (see below);
    a path written in a form it does not recognise stays and is found by
    `ticket check` as a broken link.

### What this does not change

- `workflow.docs.adr` stays a configurable key, default `docs/adr`, which is the
  kind `adr`; ADR 0020's location rule is unchanged. When a project sets
  `docs.adr` elsewhere, `init` creates and `migrate` moves that folder instead
  of `<docs.root>/adr`, and the guard accepts it.
- The content of a ticket folder (`INDEX.md`, `LOGBOOK.md`, `delegations/` and
  so on) and the content of `docs/workflow/` do not change; only their place.
- `maestro task open|close` keep their steps and exit codes (ADR 0025); only the
  ticket path they read changes where they read one.
- The ticket pattern and branch prefix (`workflow.ticket.pattern`,
  `workflow.ticket.branch_prefix`) are unchanged.

### Layout

```text
<docs.root>/                 default: docs
  tickets/<ticket>/          INDEX.md, LOGBOOK.md, delegations/, ...   (Q63)
  findings/
    internal/  external/  archived/                                   (Q65)
  adr/                       <docs.adr>, default docs/adr; NNNN-<slug>.md
  rfcs/
  prds/
  brainstorms/
  discussions/
  issues/
  workflow/
  agents/
```

Each kind folder holds a `README.md` of three lines: what the kind is, who
writes it, and its format. Nothing else is at the root of `<docs.root>`.

```mermaid
flowchart TD
  I["maestro docs init / maestro setup"] --> L["layout of ten kinds"]
  M["maestro docs migrate"] --> L
  G["guard: refuses a folder outside the ten"] --> L
  C["ticket check: warns about a structure outside the layout"] --> L
  O["old layout"] -- "doctor, ticket check: FAIL" --> H["maestro docs migrate --dry-run"]
  H --> M
```

### Command contracts

Conventions follow `maestro task` and `maestro ticket` (ADR 0025, 0027): each
step prints `OK <id> <what>`, `FAIL <id> <why>` (and `WARN <id> <why>` where a
step may only warn), the command stops at the first `FAIL`, strict parsing (an
unknown flag, a flag without a value or an unknown subcommand exits 2). The docs
root is `workflow.docs.root`, resolved from the root of the current git working
tree, so the commands work from any subfolder of it.

`maestro docs init`

- Arguments: none required. `--root <path>` is not offered; the root is the
  config key.
- Steps: D1 the docs root and the git tree resolve; D2 each of the ten kinds is
  created if absent, with its README if the README is absent; an existing
  folder or README is never overwritten and never edited (idempotent);
  `findings` is created with `internal/`, `external/` and `archived/`.
- Called by `maestro setup`. It creates no ticket and moves nothing.
- Exit codes: 0 every step `OK`; 1 a `FAIL` (for example D1, or a path that is a
  file where a folder is needed; nothing is half-created: checks run before any
  write); 2 usage error.

`maestro docs migrate [--dry-run]`

- Arguments: `--dry-run` writes nothing and prints every step it would run, with
  the same `OK`/`FAIL` lines prefixed by `DRY`. No other argument.
- Steps: M1 the working tree is clean (otherwise refuse), or holds only the
  changes of an earlier interrupted run of this migration, in which case the run
  resumes and finishes. Those changes are: the moves; Markdown and YAML files
  whose working-tree text is the committed text or what this migration writes,
  with the index holding the same or the committed text; any other moved file
  with the committed content in both the index and the working tree; and the
  files `docs init` creates, with exactly the text it writes. File modes of the
  Markdown and YAML files are not compared. Anything else, such as an unrelated
  edit or untracked file, a staged add inside a moving folder, a staged deletion
  or an unrelated rename, is refused with the path named;
  before touching anything it checks that the docs root and every file to
  rewrite are writable (otherwise FAIL, nothing changed); M2 the old layout is
  recognised (otherwise `OK M2 already in the new layout`, exit 0, nothing
  changed, no path rewritten: a second run on a migrated tree is a no-op, and
  prose that names an old path on purpose stays; the rewrite runs only when the
  run moves something or resumes a migration); M3 the plan has no collision (no destination exists with
  other content); M4 `git mv` of each loose folder into its kind (see the table
  below); M5 `git mv` of `findings/` to `<docs.root>/findings/`; M6 rewrite of
  links and cited paths; M7 `docs init` for the kinds still missing; M8
  confirm: nothing loose at the root (M8 does not check links: a link that does
  not resolve is a `WARN` of M6). After
  each of M4 to M7 the paths it touched are staged (`git add`), so an
  interruption leaves one consistent staged set that M1 accepts on the rerun.
- Moves (old to new): `<docs.root>/<ticket>/` to `<docs.root>/tickets/<ticket>/`
  for each folder whose name matches `workflow.ticket.pattern` and that holds an
  `INDEX.md`; `findings/{internal,external,archived}` at the repository root to
  `<docs.root>/findings/{internal,external,archived}`; `docs/workflow/`,
  `docs/agents/` and `<docs.adr>` stay where they are (already kinds).
- Rewrites (M6), in `*.md`, `*.yaml`, `*.yml` under `<docs.root>`, plus
  `AGENTS.md`, `CLAUDE.md`, `.maestro/` and `PROGRESS.yaml`: (a) relative
  Markdown links whose target moved, recomputed from the new location of both
  ends; (b) the paths cited in records, `FINDINGS.md`, ADRs, delegation records
  and the next-session prompt, when the cited text is the old path of a moved
  folder or file, as a whole path segment (`findings/internal/FIND-...` becomes
  `docs/findings/internal/FIND-...`; a string that merely contains the word is
  untouched).
- Refuses (exit 1, nothing changed): a dirty working tree (M1); a destination
  that already exists with other content (M3); a folder at the root that is
  neither a kind nor a ticket (it names the folder and says to move it by an
  ADR or to remove it; the tool never guesses where it goes); a repository that
  is not a git tree; a ticket folder whose name matches the pattern but holds no
  `INDEX.md` (named, not moved).
- Exit codes: 0 migrated, or already in the new layout, or a dry run that found
  no refusal; 1 a refusal or a `FAIL`; 2 usage error. An interruption after M4
  leaves a state `git` shows; running `migrate` again continues (M2 recognises a
  partly moved tree) or `git restore` undoes it; no step deletes content.
- It never runs a commit: the human or the maestro reviews `git status` and
  commits.

`maestro docs new <kind> <slug> [--ticket <id>]`

- Kinds: `brainstorm`, `discussion`, `rfc`, `prd`, `issue`. The slug is
  lowercase letters, digits and hyphens, so it cannot leave its folder.
- File: `<docs.root>/<kind>s/<name>.md`; `<name>` is `<YYYY-MM-DD>-<slug>`
  (local date) for brainstorm and discussion, and `<slug>` for rfc, prd and
  issue.
- Header (YAML front matter): `author`, `participants` (`[author]`), `date`,
  `ticket` (the `--ticket` value, else empty), `status: open`, `origin`
  (empty). Then a title made from the slug and the sections of the folder's
  README: prd: Problem, Users, Requirements, Out of scope; rfc: Problem,
  Proposal, Alternatives, Open questions; discussion: Question, Positions,
  Outcome; issue: Evidence, State; brainstorm: none (free text).
- `author` is the person's alias: `alias:` of `.maestro/state/user.yaml`
  (lowercase letters, digits and hyphens; local state written by
  `maestro setup`; a linked worktree without the file reads the main
  checkout's). With no file, or an invalid alias, it is a slug of
  `git config user.name`, else of the system login; a name that holds `@` is
  skipped. Never the e-mail. If none gives a value, it is a `FAIL N4`.
- Steps: N1 the git tree and the docs root resolve; N2 the kind folder exists
  (otherwise `FAIL`, pointing to `maestro docs init`; nothing is created); N3,
  only with `--ticket`, `<docs.root>/tickets/<id>/` exists; N4 the author; N5
  the file is created. It never overwrites: an existing file is a `FAIL N5`.
- Exit codes: 0 created; 1 a `FAIL`, nothing written; 2 usage (unknown kind, bad
  slug, unknown flag, `--ticket` without a value or given twice).

`maestro docs status`

- No argument. Steps: S1 the git tree and the docs root resolve; S2 one line per
  kind of the layout, `OK S2 <kind>: <n> documents`, with `(empty)` when it has
  none and the pointer to `maestro docs init` when the folder is missing.
- A document is a `*.md` file directly in the folder, `README.md` aside; for
  `findings`, in `internal/`, `external/` and `archived/`; for `tickets`, a
  ticket folder (`_template/` aside).
- Read only. Exit codes: 0 reported; 1 `FAIL S1` outside a git tree; 2 usage.

The guard (name and hook point left to the implementation, see "Points left
open")

- Refuses creating a folder at the root of `<docs.root>` whose name is not one
  of the ten kinds (nor the configured `docs.adr` folder). A file at the root
  other than `README.md` is also refused. The refusal prints the ten names and
  says a new kind enters by ADR. Decision values follow ADR 0022 and 0023.

`maestro ticket check` new step

- A step (id to be fixed in implementation, suggested `S1`, because `L1` is the LOGBOOK step): `WARN S1 <path>
  is outside the layout` for each folder or loose file at the root of
  `<docs.root>` that is not one of the ten kinds, and for each ticket folder
  not under `tickets/`; `OK S1 layout` otherwise. In the old layout the step is a
  `FAIL S1` that says the command `maestro docs migrate --dry-run` (Q67). The
  same FAIL and command are printed by `maestro doctor`. The split is on
  purpose: a layout drift is a `WARN` (the work can go on), the old layout is a
  `FAIL` (every path a command reads is wrong until the migration runs). Steps
  that read a missing path, such as `R1`, fail on their own condition.

### Enforced vs only stated

- **Enforced by the tool** (to be tested): `init` creates exactly the ten kinds
  and READMEs without overwriting; `migrate` refuses a dirty tree, is idempotent,
  rewrites as listed, and `--dry-run` writes nothing; the guard refuses a root
  folder outside the set; `ticket check` and `doctor` FAIL in the old layout with
  the command; guards and commands read only `<docs.root>/tickets/<ticket>/`.
- **Only stated:** that agents and humans keep content inside the right kind
  (what belongs in `rfcs/` and not in `discussions/`) is the README text; that
  nobody moves a folder by hand (Q56) is detected only at the docs root; the
  guard cannot see a folder created by a program that is not a hooked tool
  (FIND-INT-001: guards intercept Bash and the file tools they are registered
  for); the rewrite finds what it recognises, not every prose mention; that an
  existing project runs `migrate` is not forced beyond the FAIL.
- **Producers, checked:** `docs new` and `docs status` exist. `ticket check`
  warns (never fails, Q72) when the last `LOGBOOK.md` entry has no valid
  `Records:` line (`L2`; the last such line of the entry is judged, and valid is `none: <reason>` or only existing files), a
  path listed by that entry is not an existing file (`L3`), an ADR of the ticket
  from `workflow.docs.adr_origin_from` on cites no existing RFC or discussion
  (`K1`), an accepted RFC of the ticket is
  cited by no ADR (`K2`), or a `type: new-task` ticket links no PRD (`K3`). The
  `stop-logbook` hook blocks the end of a turn, once, when the work is recorded
  and the last entry lacks a valid `Records:` line.
- **Producers, only stated:** that a document is created when its moment comes
  (no check finds a brainstorm or discussion never written), that the reason of
  a `none` is true, that a finding marked "new ticket: yes" cites its issue or
  tracker number, and that `type:` says what the ticket is.

### What `migrate` does to this repository

The migration of this repository is done by `maestro docs migrate`, not by hand
(Q56 and Q64), after `--dry-run` has been read. Expected: `docs/CLAUDE-KIT-001/`
to `docs/tickets/CLAUDE-KIT-001/`; `findings/` to `docs/findings/`; every cited
path (this ADR's own links included) rewritten by the tool. The Phase 8
implementation records the result in a delegation record.

## Validation criteria

Written test-first, real files and a real git repository, no mocks:

- `maestro docs init` on an empty `docs/` creates the ten kinds with READMEs
  and `findings/{internal,external,archived}`; a second run changes nothing; an
  existing README is not overwritten; `setup` calls it.
- `maestro docs migrate --dry-run` on a copy of the old layout writes nothing
  (`git status` unchanged) and lists every move and rewrite; `migrate` then
  gives the new layout, `git status` shows the renames (`git mv`) and the
  rewritten files, all staged, and a second `migrate` prints `OK M2 already in
  the new layout` and changes nothing, even where a file names an old path on
  purpose; an interruption in M4 to M8 is finished by running `migrate` again.
- `migrate` refuses: a dirty tree, an existing destination, an unknown root
  folder, a non-git directory; each leaves the tree byte-identical.
- Rewrites: a relative link, a cited path in `FINDINGS.md`, an ADR and a
  next-session prompt are rewritten; a similar string that is not a path is not.
- `docs new` creates each of its five kinds with the header; a duplicate, a bad
  slug, an unknown kind, an unknown ticket and a missing folder write nothing.
  `docs status` lists the ten kinds with their counts and marks the empty ones.
- The guard refuses `docs/runbooks/` and allows each of the ten kinds and the
  configured `docs.adr`.
- `ticket check` and `doctor` in the old layout print FAIL and the command
  `maestro docs migrate --dry-run`; in the new layout, `OK`; a stray root folder
  gives `WARN`.
- Every guard and command that read `<docs.root>/<ticket>/` (the list in
  "Consequences") reads `<docs.root>/tickets/<ticket>/` and nothing else; a
  ticket in the old place is found by none of them.
- The repository migrated by the tool passes `maestro ticket check` with 0 FAIL
  and 0 WARN, `npm run verify` is green, and the antagonist reviews the phase.

## Contracts and payloads

Layout contract: the set of kinds is the ten names above, fixed in the product;
`<docs.adr>` is the only configurable folder; a ticket is
`<docs.root>/tickets/<ticket>/` where `<ticket>` matches
`workflow.ticket.pattern`.

Output, one line per step, stopping at the first `FAIL`:

```text
OK D2 created docs/rfcs/ with README.md
FAIL M1 the working tree is not clean; commit or stash, then run `maestro docs migrate --dry-run`
FAIL S1 old layout found (docs/CLAUDE-KIT-001/); run `maestro docs migrate --dry-run`
```

Exit code: 0 when every step is `OK` (a `WARN` does not fail), 1 at the first
`FAIL` or a refusal, 2 for a usage error. Each README has three lines, for
example `findings/README.md`:

```text
What: findings the work discovered (internal: this project; external: other tools).
Who writes it: the maestro, one file per finding; archived when fixed and accepted.
Format: FIND-<INT|EXT>-<nnn>-<slug>.md with a table of fields.
```

## Points left open for the implementation

- The hook point of the guard (a `Bash` `mkdir` and the file tools such as
  Write) and its name; FIND-INT-001 limits what Bash-only guards see.
  Decided by the maestro (slice 3): the guard is `guard-docs-layout`, hooked on
  Bash (`mkdir`, `mv`, `cp`, `git mv`) and on the Write/Edit file tools.
- `docs/_template/` and `docs/README.md` are at the root today; the decisions
  give no kind for them. Proposed: `_template/` moves with `tickets/` as
  `tickets/_template/` and `docs/README.md` is the one file allowed at the root,
  to be confirmed by the human.
- The id of the new `ticket check` step.
  Decided by the maestro (slice 3): `S1`.
