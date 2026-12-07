# Enforcement matrix

What of the [workflow spec](spec.md) is enforced today, and what is planned.
Checked against the code on 2026-12-08. Phases 6 and 9 of building the kit update
this page.

"Phase" here means a phase of building the kit, not a phase of the workflow.

## Values

| Column | Value | Meaning |
| --- | --- | --- |
| Today | `hook` | Something blocks, or asks the human, before the action |
| Today | `check` | A deterministic verification reports it; it does not block the work |
| Today | `guidance` | Text only; nothing enforces it |
| Today | `none` | Nothing |
| Planned | `hook`, `check`, `skill` | The strongest mechanism a phase delivers for all or part of the requirement (`hook`, then `check`, then `skill`); a `skill` is text and enforces nothing |
| Planned | `not covered` | No phase delivers it |

Planned hooks are inactive by default and act only on an active ticket.

## Matrix

| ID | Requirement | Today | Today: where and limits | Planned | Phase | Planned: what and limits |
| --- | --- | --- | --- | --- | --- | --- |
| RF-01 | Worktree and branch per ticket; nothing on `main` | guidance | `resources/skills/ticket-init/` creates them, with the `workflow.ticket.*` settings, which no code applies; `guard-destructive` does not block commits on `main` | hook | 6 | `guard-ticket-branch` (before edits and `git commit`); `ticket-init` creates the worktree (4) |
| RF-02 | Idempotent bootstrap of the whole structure | none | `setup` writes hooks and instruction blocks idempotently, but no ticket folders, templates or runbooks | check | 4 | `setup` delivers templates, runbooks, skills and agents, with tests; no phase delivers `scripts/init-agent-env.sh` of spec §5.1 |
| RF-03 | Cold Start before any action | none |  | skill | 4 | `ticket-init` and a rule common to all kit skills |
| RF-04 | Discovery cross-check against documents, tickets, code, logs, database | none |  | not covered | — | No phase lists this cross-check |
| RF-05 | Grilling until no doubts remain | guidance | `.claude/skills/grilling/SKILL.md` | skill | 4 | `ticket-init` opens the grilling |
| RF-06 | Wayfinder block ends every analysis step | none | The installed `wayfinder` skill is a different concept | skill | 4 | `ticket-init` ends with the block; no phase checks the other steps |
| RF-07 | Wiki with the root documents, `adr/`, `delegations/` | none |  | check | 7 | `ticket check` structure; templates in 4 |
| RF-08 | One ADR per decision, with status and payloads | none | The installed `domain-modeling` skill uses another format (ADR 0020) | check | 7 | Index and status only; one decision per ADR and real payloads are not checked. ADR template in 4 |
| RF-09 | `METHODOLOGY.md` right below `ARCHITECTURE.md` | none |  | check | 7 | Presence of the page; its content and position come from the templates (4) |
| RF-10 | Antagonist, 9 criteria, at most 3 rounds | guidance | `resources/agents/antagonist/behavior.md` (nine criteria and verdict), projected as in RF-27; the 3-round limit is in `resources/skills/delegate/`. Nothing checks that it ran or how many rounds. `workflow.antagonist.mandatory` changes what `setup` and `doctor` accept and report (spec §5.12) and, when `false`, the generated maestro definition if no antagonist is listed or the default one is disabled (spec §5.11) | check | 7 | Format of `AUDIT.md`, not the quality of the review; `ticket-analyze` and the agent in 4 |
| RF-11 | Code only after approval | none |  | hook | 6 | `guard-approval-gate`: no edits outside `docs/` and `how-to/` before `APPROVED`; it reads the status, not who set it |
| RF-12 | Findings decision tree | none |  | check | 4, 7 | Partial: Phase 7 checks the finding fields only, not that the decision tree was followed; skill rules and the `FINDINGS.md` template (4) |
| RF-13 | A step without the Wiki updated is not done | none |  | hook | 6 | Partial: `stop-logbook` looks only at `LOGBOOK.md` and blocks once |
| RF-14 | RED first, with the data source hierarchy | guidance | `.claude/skills/tdd/SKILL.md` (test first; not the data hierarchy) | check | 4, 7 | Partial: Phase 7 test lint catches forbidden patterns only, not that RED came first or the data source hierarchy; `ticket-tdd` (4) |
| RF-15 | Minimal GREEN, validated in a local container with real data | guidance | `.claude/skills/tdd/SKILL.md` (minimal implementation only) | skill | 4 | `ticket-tdd` |
| RF-16 | Draft PR and babysitting until green | none | CI runs on the PR but checks no workflow rule | hook | 6 | Partial: `guard-pr-draft` forces `--draft`; babysitting is `ticket-verify` (4) |
| RF-17 | Deployed version, no regressions, 3-layer E2E | none |  | skill | 4 | `ticket-verify` |
| RF-18 | Unrelated log errors in their own `FINDINGS.md` section | none |  | skill | 4 | Skill rules and template |
| RF-19 | PR leaves draft only with conformance and evidence | none |  | hook | 6 | Partial: `guard-pr-draft` checks status and `AUDIT.md` (or the local checklist), not the evidence; in `AUDIT.md` it accepts a skip of an optional antagonist, or an override of its verdict, recorded with its reason (spec §5.4) |
| RF-20 | Review comments and decisions recorded | none |  | skill | 4 | Partial: `ticket-verify` includes review, under the common rule to update the Wiki |
| RF-21 | Sentinel every 15 min after the merge | none |  | skill | 4, 8 | `ticket-verify` procedure and guide (ADR 0014) |
| RF-22 | Closing comment on the ticket | none |  | skill | 4 | `ticket-verify` closing |
| RF-23 | Mode declared at the start, in `INDEX.md` | guidance | `resources/skills/ticket-init/` offers `workflow.mode` and the human decides; the value is validated (`src/config/workflow.ts`), nothing checks `INDEX.md` | check | 7 | `INDEX.md` front matter; `ticket-init` sets the mode (4) |
| RF-24 | Clean session and self-sufficient briefing | guidance | `.claude/agents/maestro.md` (this repository only) says clean-session subagents | check | 7 | Seven briefing sections in order; self-sufficiency itself is not checkable. Clean session: RNF-13 |
| RF-25 | Briefings and results recorded | none |  | check | 7 | Every brief has a result |
| RF-26 | Antagonist read-only; verdict in `AUDIT.md` | check | Partial: editing tools (also `Agent`, `Task` and `*`) are refused when the agent files are generated (`src/agents/subagents.ts`, `src/agents/project.ts`). `Bash` can still write; MCP tool names are not checked; a hand-edited agent file is kept. Nothing checks the verdict records | check | 4, 7 | Phase 7 checks the verdict records |
| RF-27 | Agents registered from config to `.claude/agents/` | check | Partial: `setup` projects the three default agents, or the maestro and the `maestro.subagents` entries, from `.maestro/config.yaml` into `.claude/agents/` with a recorded checksum, keeping a file edited by hand (`src/agents/project.ts`); `doctor` warns when a definition is missing or differs (`src/doctor/maestro.ts`). A refused list writes no agent file and is reported (`src/agents/subagents.ts`). A config file that cannot be read is reported and no agent file is written from it (`src/config/yaml.ts`). Instruction files outside the project and `.env` files are refused (`src/agents/source.ts`). `setup` writes no `"agent"` key in `.claude/settings.json`, but nothing verifies that none is there | check | 4, 5, 7 | Projection with checksum (4) and config blocks (5), both delivered; `doctor` validation (7) |
| RF-28 | Approved orchestration plan before any delegation | guidance | `resources/agents/maestro/behavior.md` asks for a plan and approval before execution; `setup` projects it into `.claude/agents/maestro.md` (`src/agents/project.ts`), so a `claude --agent maestro` session receives it. A definition edited by hand is kept, as this repository's is | check | 7 | `ticket check` and `doctor`; `delegate` skill (4). No phase delivers a blocking hook |
| RNF-01 | No environment-specific dependency | none |  | not covered | — | The Claude-only search at the phase gates covers other tools, not this requirement |
| RNF-02 | Rules in `CLAUDE.md`; subagents get them in the briefing | check | Partial: `src/setup/layout.ts`, reported through `src/doctor/maestro.ts`, verifies the current instruction blocks, `workflow` (a short summary in `AGENTS.md`) among them, and the `CLAUDE.md` import. `src/agents/project.ts` writes `omitClaudeMd: true` for every subagent; its effect is not verified, and nothing checks that a briefing carries the rules | check | 4 | `workflow` block among the expected ones; `omitClaudeMd` in the agent definitions (to verify) |
| RNF-03 | Secrets by reference, never printed | hook | Partial: `resources/hooks/guard-secrets.md` blocks these shell commands: (1) `cat`, `less`, `more`, `head`, `tail`, `bat`, `xxd`, `od` or `strings`, at the start of a line or after `;`, `&` or `\|`, with any number of flags starting with `-`, when the first other argument has `.env` or `.pem` at its end (`.env` also before a `.`, as in `.env.local`) or contains `id_rsa`, `id_ed25519`, `id_ecdsa`, `.p12`, `.pfx`, `.netrc`, `credentials`, or `secret`/`secrets` followed by `.yaml`, `.yml`, `.json` or `.toml`; (2) `env` or `printenv` in the same position, with no argument, alone or piped. Other ways of printing a secret are allowed, such as `head -n 5 .env`, `grep . .env`, `sed -n p .env`, `base64 id_rsa`, `printenv API_KEY`, `export -p` and `echo $VAR` (FIND-INT-024). Non-shell reads are not covered | skill | 4 | Runbooks use `${VAR}`; skill rule never to show secrets |
| RNF-04 | CLI and runbooks instead of heavy MCPs | none |  | skill | 4 | `how-to/` runbooks |
| RNF-05 | State rebuilt from the Wiki alone | none |  | skill | 4 | Cold Start; completeness of the Wiki is not provable by a check |
| RNF-06 | Every decision and result recorded with full evidence | none |  | hook | 6, 7 | Partial: `stop-logbook` (6) looks only at `LOGBOOK.md` and blocks once; append-only `LOGBOOK.md` (7); completeness of evidence is not checked |
| RNF-07 | No changes outside the approved scope | guidance | `resources/agents/maestro/behavior.md` (approval before execution), delivered as in RF-28 | check | 7 | Partial: `WARN` for files outside the declared scope; skill rules (4) |
| RNF-08 | No invented or partial data; real types | none |  | check | 7 | Partial: forbidden patterns in tests only; that data is real is not covered. No phase delivers a schema check |
| RNF-09 | Binary gates | none |  | hook | 6, 7 | Partial: hooks cover two gates only: `guard-approval-gate` (no edits outside `docs/` and `how-to/` before `APPROVED`; it reads the status, not who set it) and `guard-pr-draft` (draft PR; leaving draft depends on status and `AUDIT.md` or the local checklist, not the evidence). Status machine and verdict rules (7) |
| RNF-10 | Identical names across diagrams, rules, templates, commands | none |  | not covered | — | No phase delivers a consistency check |
| RNF-11 | The human is the last gate | guidance | Partial: `.claude/skills/grilling/SKILL.md` leaves decisions to the user and says not to act before they confirm (grilling sessions only; nothing on answering for sources and ADRs). `resources/agents/maestro/behavior.md` (never start on an assumed yes) also says it, delivered as in RF-28 | skill | 4 | Human gate in `ticket-analyze`; no mechanism proves who changed the status |
| RNF-12 | A minimal local mode that fits a short session | none |  | not covered | — | `mode: local` is delivered, but its cost was never sized (spec §10, L3) |
| RNF-13 | No Executor or Antagonist session is reused | guidance | `.claude/agents/maestro.md` (this repository only) | hook | 6 | `guard-fresh-session`, feasibility to verify; if not possible it becomes a `check` |
| RNF-14 | Executor and Antagonist independent | none |  | skill | 4 | `delegate` skill; definitions do not mention each other |
| RNF-15 | Cheapest model that can handle the task | guidance | `resources/agents/maestro/behavior.md` (model sized to the slice, not the largest), delivered as in RF-28 | check | 7 | `FAIL` for a model above the default without approval; fit of the model is not checkable |

## Hooks that exist today

| Hook | Effect | Requirement |
| --- | --- | --- |
| `resources/hooks/guard-secrets.md` | Blocks these shell commands: (1) `cat`, `less`, `more`, `head`, `tail`, `bat`, `xxd`, `od` or `strings`, at the start of a line or after `;`, `&` or `\|`, with any number of flags starting with `-`, when the first other argument has `.env` or `.pem` at its end (`.env` also before a `.`, as in `.env.local`) or contains `id_rsa`, `id_ed25519`, `id_ecdsa`, `.p12`, `.pfx`, `.netrc`, `credentials`, or `secret`/`secrets` followed by `.yaml`, `.yml`, `.json` or `.toml`; (2) `env` or `printenv` in the same position, with no argument, alone or piped. Other ways of printing a secret are allowed, such as `head -n 5 .env`, `grep . .env`, `sed -n p .env`, `base64 id_rsa`, `printenv API_KEY`, `export -p` and `echo $VAR` (FIND-INT-024) | RNF-03, in part |
| `resources/hooks/guard-destructive.md` | Blocks or asks before destructive shell commands | None of the RF or RNF; it does not protect `main` |
| `resources/hooks/protect-authorship.md` | Blocks a shell command only when its text contains `git commit` (exactly so, with one space) and also `co-authored-by:` (any case) followed, before the next `"`, by `Claude`, `Anthropic` or one of the four other tool names in the script (only the first letter may be either case), or by `noreply@` (lowercase). The trailer is read from the command text only. So these pass: `git -C <dir> commit`; a message kept in a file or variable, or typed in an editor; `--trailer "Co-authored-by=…"`; a name not in the list or in all capitals; a name with a `"` between the colon and it. The text read can run past the trailer line, so a human trailer is also blocked if a listed name follows it before the next `"`, or if its address contains `noreply@`. The file cites a `commit-msg` git hook that does not exist (FIND-INT-021) | None of the RF or RNF |
| The other files in `resources/hooks/` | Do not block | None |
