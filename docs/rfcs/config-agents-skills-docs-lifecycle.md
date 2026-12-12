---
author: bcalmon
participants: [bcalmon, maestro]
date: 2026-12-12
ticket: CLAUDE-KIT-001
status: open
origin: docs/discussions/2026-12-12-design-rounds-config-agents-skills-docs.md
---

# RFC — a living config, one source for agents, guided skills, and a docs life cycle

Status `open`: proposed with the human, open for comment. The outcome becomes
ADRs (see Plan). Language `en_US`.

## Problem

1. `.maestro/config.yaml` is a static file. `project` and `system` keep the
   values of the day it was created (`system.os` only; distro, cpu, gpu and ram
   empty). No command updates them and no hook reads them. The `agents` and
   `workflow` blocks are missing in this repository (`maestro doctor` warns).
2. Agent definitions have no single source of truth. Copies exist in
   `resources/agents/`, `.maestro/subagents/` and the generated
   `.claude/agents/`; `.agents` is a symlink to `.claude` here. The seed never
   overwrites (`src/agents/seed.ts`), so this repository's generated maestro
   carries the old short text, not the current 97-line behavior. The executor
   and the antagonist are not generated here at all.
3. Subagents declare no tools, skills or limits in a visible place.
   `capability.skills` is only checked for existence (`src/agents/subagents.ts`);
   `mcp_servers`, `context_budget` and `reasoning_effort` are never read.
4. Nothing guides the user, or the maestro, to the skill that fits the request
   and the stage. The delegation plan has no tools, skills, prohibitions or
   sources.
5. Skills: one accepted source (`src/skills/source.ts`); a user skill with the
   name of a source skill makes the installer refuse the whole set
   (`src/skills/install.ts`); there is no proxy or `extends`.
6. Five of the ten wiki kinds have a README and nothing else, and nothing
   produces or requires them: `prds/`, `rfcs/`, `brainstorms/`, `discussions/`,
   `issues/` (ADR 0028 created the folders without producers).
7. Nothing consolidates a finished ticket into the project documentation, and
   nothing builds a documentation snapshot for a project that arrives with poor
   or no documentation.
8. `maestro setup` outside Claude Code does nothing and exits 0.
9. No notion of who works: no alias, no owner.

## Proposal

### Principles

- Every fact is declared or computed by code, never inferred by the agent.
- `.maestro/config.yaml` is the one place for configuration decisions.
- Three layers, weakest to strongest: factory (the package), project
  (`.maestro/config.yaml`, `.maestro/agents/`, `.maestro/skills/`, versioned),
  local (`.maestro/state/`, ignored). `maestro config show`, `agents show` and
  `skills show` print the effective result and the layer of each part.
- Generated files carry a `GENERATED` header and are always regenerated; the
  customization goes through the override.

### Agents

- The factory text stays in the package and is not copied. The project holds
  `.maestro/agents/<name>/` only for an override (`replace` or `append`).
- Per role, the config has `allowed` (ceiling), `recommended` and `forbidden`
  for tools, skills and sources. Factory profiles: executor reads, searches,
  edits, runs Bash, with implementation skills; antagonist cannot edit, runs
  read-only Bash, has read-only web access, with review skills; maestro
  orchestrates, asks, and has the whole catalog.
- `maestro agents sync` regenerates `.claude/agents/*.md`, prints the diff of
  what a manual edit would lose, and records it in `install.json`. `doctor` and
  the session hook warn when a definition is stale.
- The orchestration plan gains the columns Tools, Skills, Forbidden and
  Sources; the briefing gains a Capabilities section; `guard-delegation-plan`
  checks the choice is inside the ceiling. The ceiling is enforced by the
  generated definition; what an agent does inside it is an instruction.
  Claude Code fixes the tools in the definition, so per-call narrowing is not
  guaranteed; agent variants are a future option.
- External sources: `research.trusted_sources` in the config; a claim about an
  external API, version or behavior cites the source and the consultation date
  in the result; `maestro ticket check` warns when a `Sources` section is
  missing.

### Config that lives

- `maestro config sync` detects `project` (language, package manager, test
  framework) and `system` and writes them, printing the diff; it never
  overwrites a value marked `required`. `project` is in `config.yaml`;
  `system` is in `.maestro/state/system.yaml`.
- `maestro context` (read-only) reports config drift, active project, phase
  and ticket, stale agent definitions and the recommended skill; the
  session-start hook injects it. A hook never writes. `doctor` fails on drift.
- Dead fields are read or removed.

### Skills

- `skills.sources` is a list (default `mattpocock/skills`), each with a hash in
  the lock. Own skills live in `.maestro/skills/`, which `setup` never touches,
  and are projected to `.agents/skills` and `.claude/skills`.
- The project folder wins on a name clash, explicitly and listed in the report;
  a name clash no longer aborts the set.
- A skill with `extends: <upstream skill>` inherits it and replaces or adds
  sections, resolved at projection (the proxy).
- The catalog (stages, when to use, next skills) is in `config.yaml` with
  layered factory defaults. `maestro skills next` crosses it with ticket phase,
  git and config and prints the skill and the following ones. The mapping of the
  person's sentence to an intent stays a judgment of the agent, inside a closed
  catalog. `setup` prints the initial path.

### Wiki records and their producers (phase 8c)

| Kind | Produced when | By | Verified by |
| --- | --- | --- | --- |
| brainstorm | an exploration before any proposal | the maestro, at the end of a grilling or exploration session | the `Records:` field of the `LOGBOOK.md` entry |
| discussion | a conversation with a decision that does not become an ADR | the maestro, from the conversation | the same field |
| rfc | any proposal that may become an ADR | the maestro with the human; `open`, `accepted`, `rejected` | every ADR cites its origin RFC or discussion (WARN); an accepted RFC without an ADR (WARN) |
| prd | before `ticket-init` of a new task | the human with the maestro | the `INDEX.md` of a new-task ticket links a PRD (WARN) |
| issue | a finding with "new ticket: yes" | the maestro | the finding cites the `issues/` file or the tracker number |

- `maestro docs new <kind> <slug> [--ticket <id>]` creates the file in the right
  kind with a header (author alias, participants, date, ticket, status, origin)
  and refuses a duplicate. `maestro docs status` counts documents per kind and
  marks the empty ones.
- Each `LOGBOOK.md` entry carries `Records:` with the created paths or
  `none: <reason>`. `ticket check` verifies the paths exist; `stop-logbook`
  blocks the end of a turn once when the field is missing. A hook cannot know a
  discussion happened, so `none` needs a written reason, reviewed at the gate.

### Identity

- `user.alias` is local state (`.maestro/state/user.yaml`); `setup` asks and
  suggests a slug of `git user.name` or the system login, never the e-mail. The
  config may hold an optional `team.aliases` roster to validate.
- Every new document records `author` and `participants`. Names of files do not
  change, except the ticket.
- The ticket id becomes `<alias>-<id>` in folder, branch, worktree and PR. The
  alias is not parsed from the name (it may contain a hyphen); it is stored as
  `owner:` in `INDEX.md`, which the lookup reads. A change of owner is
  `maestro ticket transfer` (`git mv` plus link rewrite, as `docs migrate`
  does). The rule applies to new tickets; the ticket CLAUDE-KIT-001 is not
  renamed.

### Ticket close and reconcile

- `maestro ticket close` moves the states `DONE`, `CONSOLIDATED`, `CLOSED`.
  `maestro task close` stays the git and worktree step.
- Two kinds of document: records (ADR, RFC, discussion, finding, brainstorm)
  are history, changed only in status; state documents (README, architecture,
  requirements, how-to, workflow) must be true today, and consolidation acts on
  them.
- `maestro docs reconcile`, one feature with two triggers:
  - `setup` in an existing project: reads the code (graph), the old documents,
    external documents the person points at, and a grilling; proposes a current
    snapshot without legacy or inaccurate text.
  - `ticket close`: reads the ticket records.
- Steps: a deterministic inventory; a disposition table where every record is
  `promoted:<path>`, `superseded`, `discarded:<reason>` or `stays in the
  ticket` (`ticket check` fails on a record without a disposition); the maestro
  proposes what enters, leaves and changes in each state document, including
  what is still to come; the human approves item by item; the antagonist checks
  the result against the code; each new claim cites evidence (a path or a
  command) that the check verifies exists. An old document leaves only with the
  human's approval.
- Retention: `workflow.ticket.on_close: keep | archive | delete`, `keep` by
  default. `delete` needs the config value, a passed consolidation and no
  document outside the ticket pointing inside it. Today ADRs and findings cite
  evidence inside `tickets/`, so consolidation must bring needed evidence up or
  rewrite the citation before any delete.

### Other tools

Claude Code stays the only target. The CLI (`ticket`, `task`, `docs`, `guard`,
`doctor`, `config`, `skills`) is portable. Outside Claude Code `setup` fails with
exit 1 and a message instead of exiting 0 in silence. The compatibility matrix
documents what is portable (the CLI, `AGENTS.md` if the tool reads it, skills
if the tool reads `.agents/skills`: not verified) and what is not (hooks,
subagents, enforcement). A `generic` target is reserved, not built.

## Alternatives

- Seeded copies with checksum refresh, or everything inside the config: rejected
  for duplication and unreadable long texts.
- A hook that syncs the config: rejected, it would change a versioned file
  unseen.
- A keyword hook for skill suggestions: rejected as noisy.
- Agent variants for per-task tool limits: kept as a future extension.
- A second adapter or a `generic` target now: rejected for this scope.
- Two features for onboarding and close: merged.

## Plan

| Where | What |
| --- | --- |
| Phase 8c of CLAUDE-KIT-001, before ADR 0028 is accepted | the record flow (`docs new`, `docs status`, `Records:`, `ticket check` rules, hook, skill text), an amendment of ADR 0028 with the producers, the alias in local state and in metadata, the cheap setup fix outside Claude Code, the refresh of the old maestro text (FIND-INT-035) |
| Phase 8 gate, then Phase 9 | as planned |
| Consolidation of ticket 1, by process | disposition table, update of the state documents, the antagonist, then close; the prototype of the tool |
| Ticket 2 | `docs reconcile`, `ticket close`, `ticket transfer`, the id `<alias>-<id>`, the living config, agents in layers, skills, catalog, policy per role |

Estimates: phase 8c 1 to 2 sessions; Phase 9 1; consolidation 1; ticket 2 six
to eight, each phase with the antagonist.

## Open questions

- Rename this repository's ticket to carry the alias? Recommended: no.
- Backfill beyond the design discussions of ADRs 0026 to 0028?
- Does Claude Code deliver session-start context in every version, and does it
  read `.agents/skills`? Not verified; the proposal does not depend on either.
- `extends` needs its own ADR and conflict tests; it is the riskiest part.

## Evidence (read by the maestro on 2026-12-12)

- `src/targets/registry.ts` (one target), `src/setup/run.ts:259-267` (no
  evidence: "target ignored", exit 0), `src/skills/source.ts`,
  `src/skills/install.ts` (conflict refuses the set), `src/agents/seed.ts`,
  `src/agents/subagents.ts:101-105`, `.maestro/config.yaml`, `.claude/agents/`
  (only `maestro.md`), `docs/{prds,rfcs,brainstorms,discussions,issues}/`
  (README only).
- `npm run verify` passed on `main` at 2.1.109 when the worktree for this phase
  was opened (`maestro task open`, step A4).
