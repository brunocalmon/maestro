# Agentic Engineering Workflow — Specification

> **Adaptation:** this document is adapted from version 2.2 of the source spec. It describes the **target** workflow; [`enforcement-matrix.md`](enforcement-matrix.md) says what is enforced today.
>
> **Task life cycle:** opening and closing a task are described, with diagrams, in [`task-life-cycle.md`](task-life-cycle.md) ([ADR 0025](../adr/0025-task-life-cycle.md)).
>
> **Ticket commands:** starting a ticket, the progress cache `PROGRESS.yaml` and the Wayfinder and next-session prompt printed by the tool are described in [`ticket-commands.md`](ticket-commands.md) ([ADR 0027](../adr/0027-maestro-ticket-and-progress-index.md)).
>
> **Origin:** structured extraction from a workflow design conversation. This spec describes an agentic way of working, independent of any company and project; executed by Claude Code.
> **State:** v2.2 · Claude-only, 3 roles (Maestro, Executor, Antagonist), one agent each by default (§5.11); the Maestro is the session's main agent (`claude --agent maestro`). Decisions are cited as `D1…D17` (§9). Points the conversation left open are in [§10](#10-gaps-and-open-points).
> **Visuals:** SVGs in [`visuals/`](visuals/) (they render inline on GitHub). Processes and sequences in Mermaid.

| § | Section | What it answers |
|---|---|---|
| 1 | [Context and problem](#1-context-and-problem) | Why this exists |
| 2 | [Mini-world](#2-mini-world) | Who acts, on which artifacts, with which vocabulary |
| 3 | [Requirements](#3-requirements) | What the system must do (RF) and how it must behave (RNF) |
| 4 | [Core](#4-core--invariant-principles) | The invariants that are not negotiable |
| 5 | [Interfaces](#5-interfaces) | File structure, contracts (Wiki, ADR, briefing, agent), skills and documentation conventions (§5.9) |
| 6 | [High-level design](#6-high-level-design) | The end-to-end pipeline |
| 7 | [Deep dives](#7-deep-dives) | Each mechanism in detail |
| 8 | [Application to tools](#8-application-to-tools) | How the spec maps to Maestro |
| 9 | [Decision history](#9-spec-decision-history) | How the spec evolved, and the correspondence with the design |
| 10 | [Gaps](#10-gaps-and-open-points) | What was left unanswered |

---

## 1. Context and problem

### 1.1 Context

Engineering work with AI agents (Claude Code) pays off more when it follows an explicit process. This document formalizes one such process, practiced day to day: from the ticket to the closed ticket, with a human responsible for the decisions, a **Maestro** that orchestrates, and disposable agents (Executor and Antagonist) working within clear limits.

It is a **workflow model**, not a plan for a specific project. It can be applied to any repository, from a production feature to a prototype.

### 1.2 The problem

Without an explicit flow, the use of AI agents tends to fail in predictable ways:

| Failure | Consequence |
|---|---|
| **Excessive proactivity** | The agent fixes, refactors or "improves" things out of scope; regressions and changes nobody asked for |
| **Invented test data** | Green tests that prove nothing (`"id-test"` where a UUID is expected) |
| **Context loss between sessions** | Each session restarts from zero, or depends on the history of a chat |
| **Self-approval** | An LLM that writes and reviews its own plan approves it in the first round |
| **Secret leakage** | Credentials enter the model's context and logs |
| **Decisions without a trail** | Nobody knows what was read, decided and why |
| **Process tied to one environment** | The flow depends on the skills, MCPs and commands of a specific machine and is not reproducible in another repository |
| **Accumulated and contaminated context** | An agent that remembers everything inherits biases and assumptions from the previous session; the one who implements and the one who validates mix up what they know |

> **Problem statement.** Define an agentic workflow that is **project-independent, reproducible and auditable**, executed by Claude Code, in which each rule neutralizes one of the known failures above.

### 1.3 Proposed solution

An **agentic engineering kit**: a set of rules, templates, skills, agents and runbooks, versioned in the repository itself. Besides Claude Code, it uses only open and local tools (Git worktrees, Markdown, Docker, Testcontainers, WireMock, `.env`, standard CLI).

| Pillar | Mechanism |
|---|---|
| Memory and living context | `docs/tickets/<ticket-id>/` (root set by `workflow.docs.root`, §5.12) generated from `<docs-root>/tickets/_template/` |
| Refinement and grilling | Maestro (main agent, the only one that talks to the human) × Executor × Antagonist + grilling + Wayfinder, encoded in `CLAUDE.md`, agents and skills |
| Clean context | New session for each delegation; self-sufficient briefing; only the Maestro has memory |
| Quality and TDD | Real data, strict schema, Testcontainers/WireMock; data hierarchy for greenfield |
| Non-proactivity | Explicit directive + findings decision tree |
| Runbooks and security | `how-to/<environment>.md` + credentials through environment variables |
| Validation and observability | `MODE=FULL` (CI/CD, deploy, sentinel) or `MODE=LOCAL` (validation in a container) |

---

## 2. Mini-world

![Mini-world](visuals/01-mini-world.svg)

**Narrative.** A **ticket** arrives already linked to the **PRD** and the **RFCs** approved by the team. The ticket type (new task, spillover, bugfix, sequence) defines which sources matter, such as old or open tickets that may overlap. The one who conducts the work is the **Maestro**: a registered agent, started as the session's main agent (`claude --agent maestro`, by explicit flag). It is the only actor with memory and context and the only one that talks to the human; the human is never the Maestro. Before any code, the Maestro grills the human and delegates to an **Executor**, by **briefing** and in a **clean session**, the reading of those sources, the existing code, the logs and the dev/stg database, and the production of the content pages of the **per-ticket Wiki**, inside an isolated **worktree**. It then delegates to an **Antagonist** (also in a clean, read-only session, which receives only the artifact and the criteria, §5.4) the audit of each version of the Wiki; the Antagonist returns the verdict to the Maestro, which records it in `AUDIT.md` and decides: it approves, or goes back to the Executor with a new briefing. The Antagonist is mandatory by default (§5.4). Executor and Antagonist never talk to each other. The **human** answers the Maestro's grilling, reviews sources and ADRs and approves the plan. Then come the RED tests with real data, the GREEN implementation, validation in a container, the draft PR, the babysitting of the pipeline and of the DEV deploy, peer review, the merge and the sentinel in STG/PROD. Every step leaves evidence in the Wiki, and the ticket closes with a consolidated comment.

### Glossary

| Term | Definition |
|---|---|
| **PRD** | Product Requirements Document — the source of the *why* |
| **RFC** | Technical proposal derived from the PRD; once approved, it is the basis of the tickets |
| **Ticket Wiki** | `docs/tickets/<ticket-id>/` (`docs` is the default of `workflow.docs.root`, §5.12) — persistent memory of everything that was read, found, decided and executed |
| **ADR** | Architecture Decision Record. **One file per decision**, with complete real payloads (or `Not applicable` with the reason, §5.3). Lives by default in `docs/adr/` (§5.3) |
| **Finding** | A recorded and classified discovery. Never fixed silently |
| **Logbook** | Append-only chronological diary; makes it possible to restart from zero |
| **How-to** | Per-environment runbook with the exact commands, for the agent and for the human |
| **Maestro** | Registered agent, started as the session's **main agent** (`claude --agent maestro`), activated by explicit flag. It grills the human, delivers the Wayfinder, delegates and decides. It is the **only one** that talks to the human and the **only one** with memory and context; it owns the records (`delegations/`, `AUDIT.md`, `LOGBOOK.md` and the `status` of `INDEX.md`; authorship in §5.2). The human is never the Maestro |
| **Executor** | Subagent that **implements solutions** (code, tests, documentation artifacts: Wiki, ADRs, plan) according to a briefing. No memory; writes only within the briefing's scope |
| **Antagonist** | **Read-only**, adversarial and pessimistic subagent that validates the delivered artifact against the briefing's criteria (reading rule in §5.4) and returns a verdict to the Maestro. No memory. Mandatory by default (§5.4) |
| **Briefing** | Self-sufficient document (contract in §5.10) that the Maestro hands to an agent. Since every subagent, in either role, uses `omitClaudeMd: true` (§5.11), the briefing must be everything the agent knows; this depends on `omitClaudeMd` (to be verified, L11/L12) |
| **Clean session** | A new agent session, without history: no Executor or Antagonist session is ever resumed or reused |
| **Grilling** | Exhaustive interrogation of the human about ambiguities, conducted by the Maestro (`grill-me` style, Matt Pocock) |
| **Wayfinder** | Checkpoint block at the end of each analysis step: state, gaps and 2–3 next steps |
| **Orchestration plan** | Plan the Maestro presents to the human **before any delegation**, with the escalation table; delegation happens only after approval, recorded in `AUDIT.md` (§5.10) |
| **Escalation table** | Table in the orchestration plan: per agent, the task, the stipulated context, the chosen model (the cheapest possible), the recommended model and the justification; the human decides (§5.10) |
| **Cold Start** | The **Maestro's** mandatory reading protocol when opening a new session on an existing task, in 6 steps (§7.2). Executor and Antagonist read only the briefing |
| **Babysitting** | Active follow-up of the PR: pipeline, review bot, deploy, logs and real tests in DEV |
| **Sentinel** | Documented procedure (part of the `ticket-verify` skill, with a guide; no daemon) that sweeps STG/PROD every 15 min after the merge; each run is a new session |
| **MODE** | `FULL` (production) or `LOCAL` (no remote CI/CD; validation in a local container). The default offered is `workflow.mode` (§5.12); the human decides |

---

## 3. Requirements

### 3.1 Functional

| ID | Requirement | Phase |
|---|---|---|
| RF-01 | Every task runs in a `git worktree` with the ticket's own branch. By default there is one branch and one PR per ticket, `feat/<ticket-id>`; `workflow.ticket.branch_prefix` and `workflow.ticket.split_prs` change this (§5.12). Exception: records written after the merge go to `chore/<ticket-id>-records`, with their own PR in `full` mode (in `local` mode the human merges the branch). Nothing is changed on `main`. | 0 |
| RF-02 | An idempotent bootstrap script creates the whole structure (folders, templates, rules, symlinks) in any repository. | 0 |
| RF-03 | When opening a session on an existing task, the Maestro runs the **Cold Start** (§7.2) before any action. | 0 |
| RF-04 | Discovery cross-checks the ticket against PRDs, RFCs, previous or open tickets, code, logs and database (dev/stg) to map overlaps, inconsistencies and impacts. | 1 |
| RF-05 | The Maestro grills the human until no doubts remain about requirements, edge cases, contracts and acceptance criteria. | 1 |
| RF-06 | Every analysis step ends with a **Wayfinder** block. | 1 |
| RF-07 | Each ticket has a Wiki with 10 root documents (including `AUDIT.md`), the `adr/` subfolder and the `delegations/` subfolder (§5.2). | 2 |
| RF-08 | Each distinct technical decision produces its own ADR, with status and complete real payloads (or `Not applicable` with the reason, §5.3). | 2 |
| RF-09 | `METHODOLOGY.md` records all methodologies and patterns used in the task and comes right below `ARCHITECTURE.md`. | 2 |
| RF-10 | The Antagonist, mandatory by default (§5.4), audits with the 9-criteria matrix and returns a verdict to the Maestro (verdict and approval rule in §5.4). The Maestro decides: it approves or delegates a new round to the Executor; at most 3 rounds since the last approved round of that delivery, then it escalates to the human. | 2 |
| RF-11 | Code starts only after `APPROVED` **and** human approval; if an optional Antagonist was skipped, after human approval alone (§5.4). | 2 |
| RF-12 | Findings follow the decision tree (§7.4): a blocker stops everything; out-of-scope bugs are only documented and classified. | 3 |
| RF-13 | A step without the Wiki updated is considered **not done**. | 3 |
| RF-14 | Tests are written first (RED), with data following the source hierarchy (§7.5), and must fail for the right reason. | 4 |
| RF-15 | The implementation is the minimum needed for GREEN and is validated locally in a container with real data. | 4 |
| RF-16 | The PR is opened as a draft; babysitting follows CI/CD, review bot and DEV deploy until everything is green. | 5 |
| RF-17 | After the DEV deploy: confirm that the instances run the PR's version, that there are no new errors or regressions, and validate E2E in 3 layers (response, logs, persistence). | 5 |
| RF-18 | Errors found in the logs that are unrelated to the PR are recorded in their own section of `FINDINGS.md`. | 5 |
| RF-19 | The PR leaves draft only with 100% conformance and evidence in the Wiki. | 5 |
| RF-20 | Each review comment, reply, change and decision (with the why) is recorded in the Wiki. | 6 |
| RF-21 | After the merge, the sentinel runs every 15 min in STG/PROD looking for anomalies tied to the merge. | 6 |
| RF-22 | The ticket closes with a consolidated comment: implementation, findings, evidence and results. | 6 |
| RF-23 | The execution mode (`FULL` / `LOCAL`) is declared at the start and recorded in `INDEX.md`. The default offered is `workflow.mode` (`local`); the human decides. | — |
| RF-24 | Every delegation (Executor or Antagonist) uses a **clean session** and a **self-sufficient briefing** (§5.10); the Maestro brings the agent everything it needs. | — |
| RF-25 | The Maestro records each briefing and each result in `docs/tickets/<ticket-id>/delegations/` (`NNN-<role>-brief.md` / `NNN-<role>-result.md`). | — |
| RF-26 | The Antagonist is read-only; the Maestro consolidates the verdict of each round in `AUDIT.md`. | — |
| RF-27 | Agents are registered deterministically via `.maestro/config.yaml` → `.claude/agents/`, with model and tools per agent (§5.11). By default `maestro`, `executor` and `antagonist` are projected; a non-empty `maestro.subagents` list replaces the last two. The Maestro is started as the main agent by explicit flag (`claude --agent maestro`), without `"agent"` in `.claude/settings.json`. | 0 |
| RF-28 | Before **any** delegation, the Maestro presents to the human an **orchestration plan** with the escalation table (the cheapest model that can handle the task) and delegates only after approval, recorded in `AUDIT.md` (`## Orchestration plan`). A hook enforces the record in part; `ticket check` fails without it once a delegation is recorded, and `doctor` does the same for the ticket of the current branch (§5.10). | — |

### 3.2 Non-functional

| ID | Attribute | Requirement |
|---|---|---|
| RNF-01 | Portability | No dependency on MCP, credentials or naming specific to one environment. Besides Claude Code, only open and local tools. |
| RNF-02 | Source of the rules | The workflow rules live in `CLAUDE.md` (which may import an instructions file, such as `AGENTS.md`); it is loaded by the Maestro, and every subagent uses `omitClaudeMd: true` (§5.11; to be verified, L11/L12), receiving the rules through the briefing. |
| RNF-03 | Security | Secrets live only in `.env` / `.zshrc` (in `.gitignore`) and are used as `${VAR}` in commands. The agent never prints values. |
| RNF-04 | Context economy | CLI + `how-to/` runbooks instead of heavy MCPs: fewer tokens and repeatable commands. |
| RNF-05 | Resumability | Any new session rebuilds the complete state from the Wiki alone. |
| RNF-06 | Traceability | Every decision, command, result and error has a record with evidence **in full** (outputs, screenshots, methodology). |
| RNF-07 | Non-proactivity | The AI never fixes, refactors or improvises outside the approved scope. |
| RNF-08 | Data fidelity | No invented, summarized or partial data; real types are preserved (UUID v4, ISO-8601). |
| RNF-09 | Determinism | Explicit gates with binary criteria; no step advances on "looks ok". |
| RNF-10 | Consistency | Names of files, gates, statuses and commands are identical in diagrams, rules, templates, commands and script. |
| RNF-11 | Accountability | The human is the last gate and answers for the correctness of the sources and the ADRs. |
| RNF-12 | Proportional cost | The flow must have a minimal mode (`MODE=LOCAL`) that fits in a short session, without losing the Wiki, grilling and TDD disciplines. *(Never sized: see §10.)* |
| RNF-13 | Context isolation | No Executor or Antagonist session is reused, resumed or continued; only the Maestro keeps memory (§7.9). |
| RNF-14 | Independence | Executor and Antagonist do not know or communicate with each other: the definitions and briefings of one do not mention the other or the other's reasoning. All communication goes through the Maestro. |
| RNF-15 | Model cost | Every subagent runs on the cheapest model that can handle the task (usually `haiku` or `sonnet`); a larger model only when the human explicitly asks, and always through the approved orchestration plan (§5.10, D17). |

---

## 4. Core — invariant principles

Each rule exists to neutralize a known failure mode of AI agents.

| # | Principle | Operating rule | Failure it avoids |
|---|---|---|---|
| 1 | **The repository is the memory** | Per-ticket Wiki + Cold Start | Context loss between sessions; depending on chat history |
| 2 | **Discover before executing** | No code before the double gate of Phase 2 (if an optional Antagonist is skipped, the human gate remains, §5.4) | An agent that starts coding on ambiguous requirements |
| 3 | **Adversarial review** | Antagonist (clean session, read-only; mandatory by default, §5.4) with the 9-criteria matrix (§5.4) and a round limit; the Maestro decides | Shallow self-approval of its own text |
| 4 | **The human decides and answers for it** | Human gate after the Antagonist (if an optional one is skipped, the human gate remains, §5.4); review of the sources | Delegating responsibility for correctness |
| 5 | **Non-proactivity** | Document, classify, stop if blocked | Scope change, silent fixes, hidden regressions |
| 6 | **Real data, zero mock** | Testcontainers, WireMock, stubs; strict schema | Green tests that lie; `"id-test"` in place of a UUID |
| 7 | **Isolation** | Worktree + branch per ticket | Contaminating `main` and other tasks |
| 8 | **Credentials by reference** | `${VAR}` in CLI commands | Secret leakage into the LLM's context |
| 9 | **Runbooks as interface** | `how-to/<env>.md` referenced by the skill | Tokens spent on MCPs; improvised commands |
| 10 | **If it was not documented, it did not happen** | A step without Wiki = not done | Work that cannot be audited or resumed |
| 11 | **Documentation is a spec-first Wiki** | Portal/index with a table of links, segregated pages (one concern per page), reading order problem → solution, SVG for design and Mermaid for process (§5.9) | Monolithic, noisy and hard-to-follow documentation; solution before the problem |

---

## 5. Interfaces

### 5.1 Repository structure

```text
<repo>/
├── CLAUDE.md                         # workflow rules (may import AGENTS.md)
├── .maestro/config.yaml              # agents (§5.11) and workflow settings (§5.12)
├── .claude/
│   ├── agents/                       # projection of config.yaml (§5.11)
│   └── skills/                       # workflow skills (§5.7)
│       ├── ticket-init/
│       ├── ticket-analyze/
│       ├── ticket-tdd/
│       ├── ticket-verify/
│       └── delegate/
├── how-to/
│   ├── local.md                      # build, tests, logs, queries via ${VAR}
│   ├── docker.md
│   └── session-directory.md          # which directory a session starts in
├── scripts/init-agent-env.sh         # idempotent bootstrap (not delivered yet, L5)
├── .env                              # secrets (gitignored)
└── docs/
    ├── adr/                          # ADRs of the project, one NNNN series (§5.3)
    └── tickets/
        ├── _template/                # 10 docs + adr/ + delegations/
        └── <ticket-id>/              # live copy per ticket
```

**Branches.** By default there is one branch and one PR per ticket, `feat/<ticket-id>`. `workflow.ticket.branch_prefix` changes the prefix and `workflow.ticket.split_prs: true` allows a ticket to be split into several sequential PRs (§5.12). The tree above shows the default `workflow.docs.root` and `workflow.docs.adr`; the ticket template is `<docs-root>/tickets/_template/` (ADR 0028).

### 5.2 Per-ticket Wiki contract

![Per-ticket Wiki](visuals/03-wiki.svg)

| Order | File | Required content |
|---|---|---|
| 1 | `INDEX.md` | YAML front matter (below), table of links + description of **each** page, task status, `MODE` |
| 2 | `OVERVIEW.md` | Business context, problem, goal, scope, non-scope, acceptance criteria |
| 3 | `REQUIREMENTS.md` | RF, RNF, business rules, edge cases validated in the grilling |
| 4 | `ARCHITECTURE.md` | High-level design, flow/sequence diagrams, impacted components, view of the contracts |
| 5 | `METHODOLOGY.md` | Methodologies for Discovery, decision/review, architecture patterns, tests, observability |
| 6 | `adr/` | Only `000-index.md`, which links to the ticket's ADRs in `docs/adr/`; the ticket folder holds no ADR files (§5.3) |
| 7 | `QUESTIONS.md` | Questions, answers, assumptions, code review history |
| 8 | `FINDINGS.md` | Findings, `## Out-of-Scope Bug Findings`, follow-ups, unrelated errors |
| 9 | `REFERENCES.md` | PRDs, RFCs, related tickets, runbooks |
| 10 | `LOGBOOK.md` | Immutable diary: actions, commands, results, errors, decisions |
| 11 | `AUDIT.md` | The Antagonist's verdicts, recorded by the Maestro: one `## Round N` section per round, table of the 9 criteria, a `VERDICT: …` line; each skip of an optional Antagonist, with its reason (§5.4); and the `## Orchestration plan` section (approved plan, date and decision; §5.10) |
| 12 | `delegations/` | Briefings and results of each delegation: `NNN-<role>-brief.md` and `NNN-<role>-result.md` (`NNN` sequential per ticket; `role` = `executor` or `antagonist`) |

**Authorship (single rule).** The **records** (`delegations/`, `AUDIT.md`, `LOGBOOK.md` and the `status` of `INDEX.md`) **always belong to the Maestro**. The **content pages** (`OVERVIEW`, `REQUIREMENTS`, `ARCHITECTURE`, `METHODOLOGY`, `adr/` and the others) are written by the **Executor**, under briefing, or by the **Maestro**, when consolidating the human's answers.

**`INDEX.md` front matter:**

```yaml
---
ticket: ABC-123
mode: full            # full | local
status: ANALYSIS      # DRAFT | ANALYSIS | APPROVED | IMPLEMENTING | VERIFYING | DONE | BLOCKED
updated: 2026-12-06
---
```

`status` state machine: `DRAFT → ANALYSIS → APPROVED → IMPLEMENTING → VERIFYING → DONE`, plus `BLOCKED` (reachable from any state). **Only the human** moves `ANALYSIS → APPROVED`.

**Extra pages.** The ticket Wiki may have pages beyond those listed, as long as **all** of them are linked (with a description) in `INDEX.md`; a page outside the INDEX counts as nonexistent.

**`METHODOLOGY.md` covers, at minimum:**
- **Discovery and refinement:** grilling, overlap analysis, inspection of logs and database.
- **Decision and review:** dual-agent loop, ADR granularity, acceptance criteria.
- **Architecture patterns:** Hexagonal, Contract-First, Outbox, idempotency, eventual consistency, immutability.
- **Tests and validation:** TDD, zero-mock policy, Testcontainers, WireMock, 3-layer E2E.
- **Observability and operation:** structured logs, metrics, error traceability.

### 5.3 ADR contract

**Location.** By default ADRs live in `docs/adr/`, in one sequential `NNNN` series for the whole project, one `NNNN-<slug>.md` file per decision. A ticket's `docs/tickets/<ticket-id>/adr/000-index.md` links to the ADRs of that ticket; the ticket folder holds no ADR files. `ticket check` takes an ADR as the ticket's when that index links it or its front matter has `ticket:` with the id; on the ticket's branch, step `C4` also asks for a row for each ADR the branch added whose front matter names no ticket. The location is `workflow.docs.adr` (§5.12).

**Format.** The six fields below, with status `PROPOSED | ACCEPTED | REJECTED | SUPERSEDED`. This format prevails over the one in the installed `domain-modeling` skill.

| Field | Description |
|---|---|
| Context | The specific problem of this decision (not that of the whole ticket) |
| Options evaluated | Real alternatives with pros and cons |
| Decision | One precise and verifiable sentence |
| Consequences / trade-offs | What is gained, what is paid |
| Validation criteria | How to prove the decision was implemented |
| Contracts and payloads | **Complete and real** request, response, events and persisted state; or `Not applicable`, with the reason |

`adr/000-index.md` has a table with `ID | Title | Status | Scope/Component | Link`. Examples of decisions that become separate ADRs: REST contract, messaging/Outbox strategy, persistence modeling, concurrency/idempotency rule.

```mermaid
stateDiagram-v2
    [*] --> PROPOSED: Executor drafts
    PROPOSED --> PROPOSED: Antagonist FAIL
    PROPOSED --> ACCEPTED: Maestro approves (no FAIL) + human; if skipped, human (§5.4)
    PROPOSED --> REJECTED: human rejects
    ACCEPTED --> SUPERSEDED: new ADR replaces it
    REJECTED --> [*]
    SUPERSEDED --> [*]
```

### 5.4 Antagonist contract — 9-criteria matrix

**When it runs.** The Antagonist is **mandatory by default**. A project makes it optional with `workflow.antagonist.mandatory: false` (§5.12). When optional, it runs on risk, ambiguity or the human's request. **When it is skipped**, the human approval alone closes any gate that would require its `APPROVED` (no `FAIL`), and the Maestro records the skip in `AUDIT.md` with its reason. **Whenever it is optional**, the human may close the gate at any time, whatever verdict it returned (including `CHANGES_REQUIRED`, `ESCALATE_TO_HUMAN` or the rounds used up), and `AUDIT.md` records that the verdict was overridden, with the reason. A mandatory Antagonist is not affected by this: its verdict cannot be overridden this way. `docs/adr/0018-working-agreement-pair-and-phase-gate.md` governs only how this repository builds the kit, not the workflow this spec describes.

The Antagonist is **read-only**: it writes nothing to disk. It **returns** the verdict to the Maestro, and it is the **Maestro** that records it in `AUDIT.md` (and the result in `delegations/`). **Reading rule (single, complete here):** it reads **only the artifact and the criteria** of the briefing; it does not read `delegations/NNN-executor-*` or `AUDIT.md`.

| # | Criterion | Result |
|---|---|---|
| 1 | Completeness of requirements | `PASS` · `WARN` · `FAIL` |
| 2 | Granularity and precision of the ADRs (no mixed decisions) | 〃 |
| 3 | Rigor of contracts/schemas and real payloads | 〃 |
| 4 | Concurrency, idempotency, data consistency | 〃 |
| 5 | Edge cases and failure modes | 〃 |
| 6 | Regression risk and overlaps | 〃 |
| 7 | Methodological conformance (`METHODOLOGY.md`) | 〃 |
| 8 | Strict testability without mocks | 〃 |
| 9 | Traceability and acceptance criteria | 〃 |

**Criteria by type of delivery.** The table above is the default set for **analysis/Wiki** deliveries. For **implementation (RED/GREEN)** and **E2E verification** the Maestro chooses another set of 9 criteria and declares it in the briefing's `Acceptance criteria` (for example: the RED test fails for the right reason, the GREEN is minimal, zero-mock with real data; for E2E: the 3 layers, deployed version, regressions, full evidence). Verdict and approval follow the **Return** rule, below.

**Return (verdict rule, single and complete here):** a verdict **per criterion** `PASS|WARN|FAIL`, each with evidence. `FAIL` only for an unmet contract item or a reproduced critical finding; `WARN` is a suggestion that blocks nothing and the human decides whether to treat it. `APPROVED` with no `FAIL`. The contract is written in the briefing before the audit and carried unchanged in every round of the delivery. The output is the table of the 9 criteria and the final line `VERDICT: APPROVED | CHANGES_REQUIRED | ESCALATE_TO_HUMAN`. `CHANGES_REQUIRED` only with a `FAIL`, with the list of items. **Who issues `ESCALATE_TO_HUMAN`:** the Antagonist, when a criterion depends on a decision only the human can make; the Maestro, when 3 rounds of a delivery since its last approved one run out without `APPROVED`. The three labels are part of the contract.

**Read-only × `Verification`.** The `Verification` of the Antagonist's briefing may contain only commands that **do not modify the repository**. Nothing enforces this for `Bash`: no hook or setting of the kit restricts the Antagonist's commands (§5.11, **Read-only antagonist**; L11).

### 5.5 Wayfinder block contract

```markdown
## Wayfinder
**State:** <current checkpoint in 1–2 sentences>
**Gaps / risks:** <what is missing, what can go wrong, dependencies>
**Next steps:**
1. <concrete step> [Recommended]
2. <concrete step>
3. <concrete step (optional)>
```

### 5.6 Finding contract

| Field | Values |
|---|---|
| Type | `BLOCKER` · `OUT-OF-SCOPE BUG` · `FOLLOW-UP` · `UNRELATED ENV ERROR` |
| Evidence | Output, log or screenshot in full |
| Needs a new ticket? | Yes / No |
| Order relative to the merge | `Pre-merge` (blocks) / `Post-merge follow-up` |
| Instructions | What to do to solve it (the finding already brings the path) |

### 5.7 Workflow skills

Each skill is conducted by the **Maestro**, which delegates to the Executor and the Antagonist by briefing (§5.10) and in a clean session. Skills live in `.claude/skills/`. There are five: `ticket-init`, `ticket-analyze`, `ticket-tdd`, `ticket-verify` and `delegate`. Wherever the Antagonist appears below, it is mandatory by default (§5.4).

| Skill | Input | Does (conducted by the Maestro) | Exits when |
|---|---|---|---|
| `ticket-init` | ticket-id, MODE | Maestro grills the human, creates the worktree and copies `_template/`; Executor gathers the context | Wayfinder without blocking gaps |
| `ticket-analyze` | Initial Wiki | Loop §7.3: Executor fills in Wiki + ADRs, Antagonist audits with the 9-criteria matrix, Maestro records in `AUDIT.md` and decides | `APPROVED` + human approval (skipped Antagonist: §5.4) |
| `ticket-tdd` | Accepted ADRs | Executor: RED with real data → minimal GREEN → local container → evidence; Antagonist validates RED/GREEN; Maestro records in the LOGBOOK | Green tests + evidence |
| `ticket-verify` | Green build | FULL: Executor opens a draft PR and validates CI, DEV and 3-layer E2E. LOCAL: checklist + local demo. Antagonist validates the evidence | 100% conformance recorded |
| `delegate` | Delivery type, scope, criteria | Maestro, with the orchestration plan approved (§5.10), builds the briefing, writes `NNN-<role>-brief.md`, opens a clean session of the Executor or the Antagonist and writes `NNN-<role>-result.md`. It is the mechanism used by the other skills | Result recorded in `delegations/` |

### 5.8 `how-to/` runbooks

- One file per environment (`local`, `docker` and, depending on the project, `dev`, `stg`, `prod`).
- Each command states **when to use it** and its exact form, with secrets always as `${VAR}`:

```bash
psql "${DATABASE_URL}" -c "SELECT * FROM orders WHERE id = '<uuid>'"
```

- The skill knows which runbook to open from the target environment ("I will test in DEV" → `how-to/dev.md`).

### 5.9 Documentation conventions

Style preference for this spec and for the kit (Core principle #11):

1. **Spec-first, Wiki style.** A portal/index with a table of links and the description of each page; **segregated** pages, one concern per page; easy to follow; no noise.
2. **Reading order:** context and **problem** → **mini-world** → **requirements** (RF and RNF) → **core** (invariants) → **interfaces/contracts** → **high-level design** → **deep dives** → decisions → gaps. Problem before solution.
3. **SVG × Mermaid:**
   - **SVG** (or HTML/canvas, if interaction is needed) for **design and the big picture** (mini-world, pipeline, structure, architecture). Well-crafted visuals, in a **separate file** in `visuals/`, referenced with `![text](visuals/file.svg)`. **Never** paste a large SVG/HTML inside the markdown. The `04-e2e-validation` SVG shows a decision flow, but it is included here as the **big picture** of the validation; the decision detail (the sequence and the per-layer criteria) stays in Mermaid, inline.
   - **Mermaid** for **processes, sequences, state machines and decision flows**, inline and short. Mermaid is limited for design: do not use it for the big picture.
4. **Evidence and traceability:** decisions in atomic ADRs (one per decision); findings in `FINDINGS`; everything that was done in `LOGBOOK`.
5. **Language:** that of the repository where the document lives (here, English; in the Maestro repository, the one defined in `.maestro/config.yaml`).

### 5.10 Briefing contract

The briefing is **self-sufficient**: the reader knows nothing beyond it and the files it points to. Required sections, in this order:

| # | Section | Content |
|---|---|---|
| 1 | `Role` | Who the agent is in this delegation (`executor` or `antagonist`) |
| 2 | `Task` | What to do, in a technical and structured way |
| 3 | `Acceptance criteria` | Binary acceptance criteria |
| 4 | `Context` | Pointers to files/ADRs + the essentials inline |
| 5 | `Constraints` | Scope, allowed and forbidden files, what not to do |
| 6 | `Verification` | Commands to prove the result |
| 7 | `Expected output` | Exact format of the return |

**Orchestration plan (before any briefing).** Before **any** delegation, the Maestro builds and **presents to the human** a plan with the **escalation table**, and delegates only after approval (RF-28, D17):

| Column | Content |
|---|---|
| `Agent` | `executor` or `antagonist` |
| `Task` | What the agent will do in this delegation |
| `Stipulated context` | What the Maestro will deliver in the briefing |
| `Chosen model` | The cheapest possible model that can handle the task (usually `haiku` or `sonnet`) |
| `Recommended model` | Same as, cheaper or more expensive than the chosen one; the Maestro justifies it |
| `Justification` | Why the chosen one is enough, or why the recommended one differs |

The **human** decides; a larger model only when they explicitly ask. Approval is **one per task**; reapproval is needed only if the plan changes model or cost. The approved plan is recorded in `AUDIT.md`, in the `## Orchestration plan` section, with date and decision. **Enforcement:** with `workflow.enabled`, the `guard-delegation-plan` hook refuses a delegation to a workflow subagent on a ticket branch while `AUDIT.md` records no approved plan; a plan counts as approved only when its last `**Decision:**` line is the word `approved` alone, or followed by `,`, `.`, `;` or `:`, by `—` (which may be preceded by spaces), or by a space and `by`, `on` or `per`; it does not check the model, and its limits are in [`enforcement-matrix.md`](enforcement-matrix.md). `ticket check` (step `D1`) fails when the ticket has a delegation record in `delegations/` and no approved plan, or when an agent of the project declares a model ranked above the factory default of its role and no approved plan of the ticket has a row with that role and that model ([ADR 0029](../adr/0029-ticket-check-judges-plan-and-model.md)). `doctor` reports the same with `workflow.enabled`, on a ticket branch whose ticket folder exists. Neither sees a delegation that left no record or a model passed in one call.

**What `ticket check` judges.** `FAIL` unless said otherwise: every page `ticket init` creates is present; the front matter of `INDEX.md` is valid and `status` is one of the states; the relative links of `INDEX.md` resolve; `adr/000-index.md` lists the ADRs of the ticket, each with a valid status; each finding has type, evidence, new ticket and before/after the merge; each round of `AUDIT.md` has the 9 criteria and a verdict, within the limit of rounds per delivery since its last approved round, and an approved or later `status` has an approved round, with the last round of each delivery approved; `LOGBOOK.md` only gains lines against `HEAD`; no file of `workflow.test_lint.paths` holds a forbidden pattern; changed files outside the `## Scope` of `OVERVIEW.md` are a `WARN`; every page of the ticket folder is listed in `INDEX.md`; every briefing has a result that is not empty and the seven sections in order; every antagonist result has the 9 criteria and a verdict; the orchestration plan is complete and was approved before the first delegation. `checks_from` relaxes the record checks for older records. Git, drift against `LOGBOOK.md`, the docs layout and origins are reported as `WARN` (the old layout is a `FAIL`). The exact rules: [`ticket-commands.md`](ticket-commands.md), [ADR 0030](../adr/0030-ticket-check-judges-records-with-a-cut-off.md) (records) and [ADR 0031](../adr/0031-ticket-check-judges-the-wiki-and-the-repository.md) (wiki and repository).

An agent's briefing does not mention the other agent or its reasoning (RNF-14). In the Antagonist's briefing, `Context` points **only to the artifact**, and `Acceptance criteria` holds the 9 criteria chosen by the Maestro for the type of delivery; reading as in §5.4. The Maestro writes each briefing and each result in `delegations/` (RF-25).

### 5.11 Registered agent contract

`.maestro/config.yaml` declares the agents; `setup` **projects** them to `.claude/agents/<name>.md`. By default there are **three**, declared in the `agents` block: `maestro`, `executor` and `antagonist`. `maestro` is started as the main agent (`claude --agent maestro`, explicit flag; `setup` may suggest an alias); the others are subagents, each in the role `executor` or `antagonist`. A non-empty `maestro.subagents` list replaces the two default subagents (below). Do not define `"agent"` in `.claude/settings.json`, so as not to hijack ordinary sessions. Names of tools, models and frontmatter fields below are **to be verified (L11)**.

Isolation fields (all **to be verified, L11/L12**): every subagent carries `omitClaudeMd: true` and does **not** carry the `memory` field, so that the briefing is everything they know. `maestro` has `tools` with `Agent(executor, antagonist)`, or with the listed names (to be verified, L11/L12). Resuming a subagent via `SendMessage` is possible and there is **no documented per-agent setting** to forbid it; hence the `guard-fresh-session` hook (§7.9).

| Field | Description |
|---|---|
| `name` | Agent identifier: the key under `agents` (`maestro`, `executor`, `antagonist`) |
| `description` / `task` | What it is for; guides delegation |
| `model` | Claude Code alias. Proposed defaults (to be verified against the installed Claude Code, L11): `maestro: inherit`, `executor: sonnet`, `antagonist: sonnet`. Every subagent uses the cheapest model that can handle the task; a larger model only at the human's explicit request and through the approved plan (§5.10, D17) |
| `tools` | Allowed tools (names to be verified, L11/L12). The Antagonist is meant to be **read-only**; what is enforced is under **Read-only antagonist** below. The Maestro, being the main agent, can restrict whom it delegates to (`Agent(executor, antagonist)`; only applies to the main agent; to be verified, L11/L12) and uses `AskUserQuestion` to talk to the human (to be verified, L11) |
| `enabled` | `true`/`false` |

```yaml
agents:
  maestro:
    description: Orchestrates the workflow, talks to the human, delegates and decides
    model: inherit
    tools: ["Agent(executor, antagonist)", AskUserQuestion, Read, Edit, Write, Bash, Grep, Glob, Skill]   # to be verified (L11)
    enabled: true
  executor:
    description: Implements the task of a briefing, only within the declared scope
    model: sonnet
    tools: [Read, Edit, Write, Bash, Grep, Glob]
    enabled: true
  antagonist:
    description: Validates the artifact against the briefing's criteria and returns the verdict
    model: sonnet
    tools: [Read, Grep, Glob, Bash]   # Bash can write: nothing restricts it
    enabled: true
```

**Projection rule.** `setup` generates `.claude/agents/<name>.md` (including `maestro`) from the declaration and records the checksum in `install.json`. A manual edit of a projected file in `.claude/agents/` (including the bootstrap `maestro.md`) is **preserved**; the **new projection** goes to quarantine and `doctor` emits a WARN. `doctor` also detects divergence between config, checksum and file. A disabled agent is neither written nor deleted; an invalid `agents.<name>` declaration skips that agent: `setup` says why and `doctor` warns. The file of a name no longer declared is kept, and `doctor` warns.

**Instruction files.** A file whose text goes into an agent definition (description, behavior, additional behavior, for the maestro and every subagent) must resolve, symlinks included, inside the project, and must not be `.env` or `.env.*`. Otherwise it is refused like a missing file, with the reason; its content is never printed.

**Read-only antagonist.** What is enforced: when the agent files are generated, an antagonist declaration that lists `Edit`, `Write`, `MultiEdit`, `NotebookEdit`, `Agent`, `Task` or `*` is refused, both in `agents.antagonist.tools` (that agent is not written) and in a `maestro.subagents` entry (the list is refused). A file written earlier stays. What is not enforced: `Bash` can still write; MCP tool names are not checked; a hand-edited agent file is kept, with whatever tools it lists.

**No antagonist, no list.** With an empty `maestro.subagents`, `agents.antagonist.enabled: false` and `workflow.antagonist.mandatory: false`, the maestro's `Agent(...)` tool (also when declared as `Task`) does not allow `antagonist`, and its definition ends with a `## Subagents` section saying that there is none, that the human's approval closes the gate and that the skip is recorded.

**`maestro.subagents`.** A list, empty by default. Empty, absent or null means the defaults above. A non-empty list means **only** the listed subagents, with no merge: `agents.executor` and `agents.antagonist` are ignored (D15, [ADR 0021](../adr/0021-subagent-list-replaces-defaults.md)).

```yaml
maestro:
  subagents:
    - role: executor
      identity:
        name: { value: backend-dev, mode: suggested }
      cognition:
        model: { value: haiku, mode: suggested }
    - role: antagonist
      identity:
        name: { value: reviewer, mode: required }
```

| Key of an entry | Rule |
|---|---|
| `role` | Required, plain text: `executor` or `antagonist` |
| `identity.name` | Required; matches `^[a-z0-9][a-z0-9-]*$`, at most 64 characters, unique in the list, not `maestro`; `executor` only for the executor role and `antagonist` only for the antagonist role |
| `identity.description` | Path to a file; default: the description of the role's default agent |
| `cognition.model` | Default, also when empty: the model of the role's default agent (`sonnet`) |
| `instruction.behavior` | Path to a file; default `.maestro/subagents/<role>/behavior.md` |
| `instruction.additional_behavior` | Path to a file, appended after the behavior |
| `capability.tools` | List of tool names; default: the tools of the role's default agent. An antagonist cannot list `Edit`, `Write`, `MultiEdit`, `NotebookEdit`, `Agent`, `Task` or `*` |
| `cognition.context_budget`, `cognition.reasoning_effort`, `capability.skills`, `capability.mcp_servers` | Accepted, not written to the agent file; each item in `skills` must be a text, the path of something that exists |

Every property but `role` is written as `{ value, mode }`, with `mode` `suggested` or `required`. A referenced file must exist, not be empty and obey **Instruction files** above. The list needs at least one executor, and at least one antagonist unless `workflow.antagonist.mandatory` is `false`.

With a valid list, the maestro's `Agent(...)` tool (also when declared as `Task`) is narrowed to the listed names and its definition ends with a `## Subagents` section that maps each role to its names; with no antagonist, the section says that the human's approval closes the gate and that the skip is recorded (§5.4).

**Invalid input.** The list is all or nothing: if it is not a list, or any entry breaks a rule, **no agent file is written or changed**. `setup` prints `maestro.subagents refused, no agent file written: <reason>` and still exits 0; `doctor` reports the reasons in the agent profile diagnosis.

**Unreadable file.** A `config.yaml` with a YAML syntax error, a duplicate key, a scalar or a list as the whole file, a `!!set` or `!!omap` where a block of keys belongs, or an alias to a missing anchor is not read; neither is a path that is a directory, cannot be opened for reading, or is a symbolic link to a missing file (nothing is created at its target). `setup` and `doctor` report `.maestro/config.yaml: not read: <reason>`; `setup` leaves the file as it is, writes no agent file from it, does its other steps and exits as for an invalid block; `doctor` writes nothing.

**File with no content.** An empty file, one with only comments or a null document is not an error. `setup` completes it with every default key, keeping the comments, and writes the agent files as for a new project; `doctor` reports the missing blocks and writes nothing.

### 5.12 Workflow settings contract

The `workflow` block of `.maestro/config.yaml`, with its defaults. `setup` adds the keys that are missing.

```yaml
workflow:
  enabled: false
  mode: local
  ticket:
    pattern: "^[A-Z][A-Z0-9]*(-[A-Z0-9]+)*-[0-9]+$"
    branch_prefix: feat/
    split_prs: false
  docs:
    root: docs
    adr: docs/adr
  antagonist:
    mandatory: true
  test_lint:
    forbidden_patterns: ['(?<![\w-])id-test(?![\w-])']
    paths: ["tests/**", "test/**", "**/*.test.*", "**/*.spec.*"]
```

| Key | Accepts | Meaning | Who applies it today |
|---|---|---|---|
| `enabled` | `true` or `false` | Whether the project uses the workflow | The workflow hooks (§8): when `false`, they allow without checking |
| `mode` | `full` or `local` | Default mode offered for a ticket (RF-23); mode of a push with no ticket mode | `guard-push`; the skills' text |
| `ticket.pattern` | A regular expression that compiles and matches neither an empty nor a blank text | Shape of a ticket id | The workflow hooks that look for a ticket branch (§8); the skills' text |
| `ticket.branch_prefix` | Letters, digits, `.`, `_`, `/` and `-`; no `..` or `//`; no segment starting with `.`, none ending in `.lock` before a `/`; not starting with `-` or `/`; may be empty | Prefix of the ticket branch (RF-01) | The workflow hooks that look for a ticket branch (§8); the skills' text |
| `ticket.split_prs` | `true` or `false` | Several sequential PRs per ticket (§5.1) | The skills' text |
| `docs.root` | A relative path of letters, digits, `.`, `_`, `/` and `-`; no `..` or `.git` segment; not starting with `-` or `/`; not empty | Folder of the ticket Wikis | `guard-approval-gate`, `guard-pr-draft`, `guard-push`, `stop-logbook`, `guard-delegation-plan`; the skills' text |
| `docs.adr` | A relative path of letters, digits, `.`, `_`, `/` and `-`; no `..` or `.git` segment; not starting with `-` or `/`; not empty | Folder of the ADRs (§5.3) | The skills' text |
| `docs.adr_origin_from` | A positive integer; optional, no default | First ADR number that step K1 of `ticket check` checks; absent: every ADR | `ticket check`; `setup` never adds it |
| `antagonist.mandatory` | `true` or `false` | Whether the Antagonist is mandatory (§5.4) | `setup` and `doctor` (the list rule of §5.11 and the warning below); the generated maestro definition (§5.11); `guard-pr-draft` (§7.6); the skills' text |
| `test_lint.forbidden_patterns` | A list of regular expressions that compile | Patterns forbidden in tests | `ticket check` (step `C8`) |
| `test_lint.paths` | A list of globs | Where those patterns are forbidden | `ticket check` (step `C8`) |

**Invalid input.** An absent or invalid key takes its default; the others keep their values. For an invalid one, `setup` prints and `doctor` warns `.maestro/config.yaml: workflow.<key> must be <expected>: using the default`. A block that should be a mapping and is not is reported as `.maestro/config.yaml: <block> not completed: <reason>`. With an empty `maestro.subagents`, `mandatory: true` together with `agents.antagonist.enabled: false` is also reported.

---

## 6. High-level design

![Pipeline](visuals/02-pipeline.svg)

| Phase | Input | Activities | Output | Gate |
|---|---|---|---|---|
| **0 · Isolation** | Ticket | Worktree and branch; `.env`; runbooks; Cold Start | Isolated environment | — |
| **1 · Discovery** | Ticket, PRD, RFC, related tickets | Cross-checking of sources; reading code, logs and DB; grilling | Wayfinder | No doubts left |
| **2 · Wiki + Executor × Antagonist** | Discovery findings | Maestro delegates: Executor writes the Wiki and the ADRs; Antagonist (mandatory by default, §5.4) audits; Maestro records in `AUDIT.md` and decides | Approved Wiki | `APPROVED` **and** human (skipped Antagonist: §5.4) |
| **3 · Governance** *(cross-cutting)* | Any anomaly | Findings decision tree | Classified finding | Blocker → human |
| **4 · Zero-mock TDD** | Accepted ADRs | RED → GREEN → local container | Code + evidence | Green tests |
| **5 · PR & Babysitting** | Green branch | Draft, CI/bot, DEV deploy, health, 3-layer E2E | PR ready for review | 100% conformance |
| **6 · Review & Sentinel** | PR under review | Comments → Wiki; merge; 15 min sentinel; closing | Closed ticket | Peer approval |

### Execution modes

| | `MODE=FULL` | `MODE=LOCAL` |
|---|---|---|
| Phases 0, 1, 2, 4 | Complete | Complete (same rigor) |
| Phase 5 | Draft PR, remote CI/CD, DEV deploy | **Delivery checklist and local demonstration:** request/response, logs and local DB |
| Phase 6 | Human review, merge, sentinel | Not applicable |
| E2E validation | DEV + STG/PROD | Local container |

---

## 7. Deep dives

### 7.1 Discovery and grilling

The sources depend on the **ticket type**:

| Type | Mandatory extra sources |
|---|---|
| New task | PRD, RFC, open tickets with possible overlap |
| Spillover | Original ticket, previous Wiki, what was left pending |
| Bugfix | Logs of the error, affected persisted data, ticket that introduced the bug |
| Sequence | Previous tickets in the chain and their ADRs |

If the service already exists and works, Discovery **reads the logs (via AI) to understand the real flow** and queries the dev/stg database to learn what is already there. The goal is to answer *how the task affects the application and is affected by it* and to find inconsistencies before the plan.

```mermaid
flowchart LR
    T[Ticket] --> S{Type?}
    S -->|new| F1[PRD + RFC + open tickets]
    S -->|spillover| F2[Original ticket + previous Wiki]
    S -->|bugfix| F3[Logs + affected data]
    S -->|sequence| F4[Ticket chain + ADRs]
    F1 & F2 & F3 & F4 --> X[Code + logs + dev/stg DB]
    X --> O[Overlaps · inconsistencies · impacts]
    O --> G[Maestro grills the human]
    G -->|doubt remaining| G
    G -->|none left| W[Wayfinder]
```

### 7.2 Wiki and Cold Start

The Wiki is written **across several sessions, in a loop**. For this to work, no session depends on chat memory: the Maestro's **Cold Start**, with **6 mandatory steps** (`INDEX → LOGBOOK → adr/000-index + active ADRs → FINDINGS → AUDIT.md → delegations/`), is mandatory before any action; Executor and Antagonist, being clean sessions, receive from the Maestro only what is needed in the briefing (§7.9). See the diagram in §5.2.

### 7.3 Maestro × Executor × Antagonist loop

```mermaid
sequenceDiagram
    autonumber
    actor H as Human
    participant M as Maestro
    participant E as Executor
    participant X as Antagonist
    participant W as Wiki (docs/tickets/ticket-id)

    H->>M: ticket + MODE
    M->>H: grilling and Wayfinder
    H-->>M: answers
    M->>H: orchestration plan + escalation table
    H->>M: approves the plan and the models
    M->>W: records the plan in AUDIT.md (## Orchestration plan)
    Note over E,X: never talk to each other, everything goes through the Maestro
    Note over M,X: Antagonist mandatory by default, if optional and skipped the human approval closes the gate (§5.4)
    loop until APPROVED (max. 3 rounds since the delivery's last approval)
        M->>W: writes delegations/NNN-executor-brief.md
        M->>E: NEW session + briefing
        E->>W: writes/updates docs + docs/adr/NNNN-*.md + adr/000-index
        E-->>M: result
        M->>W: writes NNN-executor-result.md
        M->>W: writes delegations/NNN-antagonist-brief.md
        M->>X: NEW session + briefing + artifact + criteria
        X->>W: reads the artifact (read-only, §5.4), assumes the worst
        X-->>M: 9-criteria matrix + VERDICT
        M->>W: writes NNN-antagonist-result.md and AUDIT.md (Round N)
        alt VERDICT = ESCALATE_TO_HUMAN
            M->>H: ESCALATE_TO_HUMAN (decision only the human can make)
        else any FAIL
            Note over M: decides and opens a new briefing with the verdict's points
        else no FAIL
            Note over M: decides to approve
        end
    end
    alt 3 rounds without APPROVED
        M->>H: ESCALATE_TO_HUMAN
    else APPROVED
        M->>H: approved Wiki for review
        H->>W: checks sources, ADRs and whether the change is the right one
        H-->>M: approves plan → Phase 4
    end
```

The sequence is: Human ↔ Maestro (grilling, Wayfinder, orchestration plan and approval); Maestro → Executor; Maestro → Antagonist. Executor and Antagonist **never talk to each other**: everything goes through the Maestro, and each call is a new session. The only one that remembers from round to round is the Maestro, via `AUDIT.md` and `delegations/`.

**Why the matrix.** A single LLM playing both roles in the same context tends to criticize lightly and approve its own text in the very first round. The separation into clean-session agents, the adversarial and read-only Antagonist, and the matrix (which forces each criterion to be assessed separately and with evidence) attack this; the round limit prevents an infinite loop.

### 7.4 Non-proactivity and findings management

```mermaid
flowchart TD
    E[Anomaly found] --> Q1{Blocks the current task?}
    Q1 -->|Yes| B[STOP immediately]
    B --> B1[Record in LOGBOOK + FINDINGS as BLOCKER]
    B1 --> B2[Notify the human and wait]
    Q1 -->|No| Q2{Related to the scope?}
    Q2 -->|Yes, can be fixed later| FU[FINDINGS: FOLLOW-UP]
    Q2 -->|Pre-existing bug| OB[FINDINGS § Out-of-Scope Bug Findings]
    Q2 -->|Unrelated environment error| UE[FINDINGS § Unrelated]
    FU & OB & UE --> C1{Needs a new ticket?}
    C1 -->|Yes| N[Record in FINDINGS that a new ticket is needed]
    C1 -->|No| C2{Before or after the merge?}
    N --> C2
    C2 -->|Before: Pre-merge| CONT[Continue the task — without touching the finding]
    C2 -->|After: Post-merge follow-up| CONT
    style B fill:#FFE4E6,stroke:#E11D48
    style CONT fill:#DCFCE7,stroke:#16A34A
```

A rule that applies to every branch: **the AI never fixes**. It documents and, if it is a blocker, stops. Not documenting is a critical error.

### 7.5 Zero-mock TDD

**Hierarchy of test data sources:**
1. **Captured real data**: request, response, events, persisted records, logs (anonymized only when there is PII, keeping format and type).
2. **Greenfield, no history**: canonical fixtures 100% compliant with the ADR schema (valid UUID v4, ISO-8601 timestamps, complete payload).

| Allowed | Forbidden |
|---|---|
| Testcontainers (databases, brokers) | Mocks of infrastructure or integrations |
| WireMock (external HTTP) | `"id-test"` where a UUID is expected |
| Contract-faithful stubs | Partial, summarized or invented payloads |

```mermaid
flowchart LR
    ADR[Strict schema in the ADR] --> R[Write RED test]
    R --> R2{Fails for the right reason?}
    R2 -->|no| R
    R2 -->|yes| G[Minimal implementation]
    G --> G2{GREEN?}
    G2 -->|no| G
    G2 -->|yes| L[Run in a local container with real data]
    L --> LB[Full evidence in the LOGBOOK]
```

### 7.6 PR, babysitting and E2E validation

![E2E validation](visuals/04-e2e-validation.svg)

Mandatory sequence: **first the health of the deploy, then the targeted test**. The commands (environment CLI, logs, curl, database client, docker) come from the runbooks and use environment variables. Each of the 3 layers is compared with the ADR contract, and only 3/3 takes the PR out of draft. The SVG above is the big picture of the validation; the decision detail stays in Mermaid (§5.9):

```mermaid
flowchart TD
    D[Deploy to DEV] --> H{Deploy health OK?}
    H -->|no| F[Finding + back to RED]
    H -->|yes| T[Targeted test]
    T --> C[Response, Logs and Persistence compared to the ADR]
    C --> K{3 of 3 conformant?}
    K -->|yes| P[PR leaves draft]
    K -->|no| F
```

**Records that let a PR leave draft.** The PR is opened with `--draft`. It may leave draft when the `status` of `INDEX.md` is `VERIFYING` or `DONE` and, according to the `mode` of the same front matter:

- `full`: the last `## Round N — verification` section of `AUDIT.md` ends in the line `VERDICT: APPROVED`. Only with an optional Antagonist (§5.4), a row of the table under `## Skips and overrides` (`| Date | Skip or override | Reason |`) does instead, when its "Skip or override" cell starts with `skip verification` or `override verification` and its reason is filled.
- `local`: the last `## Delivery checklist` section of `LOGBOOK.md` has at least one item and every item is `- [x] <criterion> — <evidence>`, on one line, with both parts filled. `AUDIT.md` is not read.

A `<placeholder>` left from a template is not filled. A skip or override of another delivery is recorded the same way, naming it (`skip analysis`, `override implementation`). What the `guard-pr-draft` hook really guarantees is in [`enforcement-matrix.md`](enforcement-matrix.md).

### 7.7 Review, merge, sentinel and closing

- **Review:** each comment goes through analysis, clarification and, if confirmed, correction. Everything is recorded in `QUESTIONS.md` and `LOGBOOK.md` with the why.
- **Merge:** the deploy to STG/PROD only happens after the merge.
- **Sentinel:** documented procedure (part of the `ticket-verify` skill and of the [operating guide](operating-guide.md#scheduling-the-sentinel)), **no daemon**, scheduled with Claude Code's mechanisms (`/loop` or a scheduled task) every 15 min, looking for problems tied to the merge that did not show up in DEV. Each run is a new session. It is not one of the 3 standard agents.
- **Closing:** a comment on the ticket with implementation, findings, evidence and results; the ticket goes to Done.

### 7.8 Security and context economy

- Credentials and connection strings stay in `.env`/`.zshrc`; the agent only writes `${VAR}` in the command and **never reads or prints the value**.
- Direct CLI instead of MCP: the secret does not enter the context and tool definitions do not spend tokens.
- Runbooks turn repetitive commands into versioned knowledge, reused by the agent and by the human.

### 7.9 Clean context and briefing

**Why.** Whoever executes forgets everything; the one who remembers is the Maestro (the "goldfish" idea). An Executor or Antagonist session that accumulates history inherits assumptions, bad habits and the defense of its own work; with a clean context, the Antagonist judges without inheriting the Executor's reasoning (§5.4), and the Executor sees only the briefing.

**Contract.** Every delegation is a new session, and an agent's session is **never** resumed, continued or reused (no resume and no message to an existing agent; RNF-13). The Maestro brings everything in the briefing (§5.10); the agent cannot depend on anything that is not in it or in the files it points to. If the Antagonist points out failures, the Maestro opens a **new** briefing to the Executor, including the points of the verdict.

**Persistence.** Each briefing and each result are kept in `docs/tickets/<ticket>/delegations/NNN-<role>-brief.md` and `NNN-<role>-result.md`; the verdict of each round is consolidated by the Maestro in `AUDIT.md`. That way the memory the agent does not have is **recorded** and auditable.

**Enforcement.** With `workflow.enabled`, the `guard-fresh-session` hook refuses a `SendMessage` to the ID or name of an `executor` or `antagonist` subagent of the same session, which is how such a session is resumed (verified on Claude Code 2.1.337). It is partial. It matches those two literal agent types only, so another type (a plugin's, one from `maestro.subagents`, a generic agent doing the same work) is not covered; its records can be edited or deleted; hooks can be disabled; and earlier output pasted into a new briefing is not seen. Not verified: a person messaging a subagent from the interface, IDs after `claude --resume`, and the workflow, team and fork paths. The full limits are in the [enforcement matrix](enforcement-matrix.md).

---

## 8. Application to tools

This spec describes the flow, not the implementation. The relation with Maestro (the kit that executes it on Claude Code) is kept in its own document, so that the spec does not depend on it:

| Document | Content |
|---|---|
| [`enforcement-matrix.md`](enforcement-matrix.md) | What of this spec is enforced today, with every limit of each hook |

**Hooks delivered today**, in `resources/hooks/`. Level `hook` refuses or asks before the action; `guidance` only adds text; `none` enforces nothing. The last column names only the main gaps.

| Hook | Level | When it acts | Main gaps |
|---|---|---|---|
| `guard-ticket-branch` ¹ | hook | Before a file-tool edit or a shell `git commit`: refuses outside a linked worktree on a ticket branch (edits pass during a rebase of one) | Other shell writes; other commands that commit |
| `guard-docs-layout` | hook | Before a file-tool edit or a shell `mkdir`, `mv`, `cp`, `git mv`: refuses a new folder or file directly under the docs root that is not one of the ten kinds or `README.md` (ADR 0028) | Programs not hooked (FIND-INT-001); MCP file tools |
| `guard-approval-gate` ¹ | hook | Before a file-tool edit on a ticket with its folder: refuses outside `<docs.root>/` and `how-to/` before `APPROVED` | Shell writes; the agent can set the status |
| `stop-logbook` ¹ | hook | At the end of a turn on a ticket with its folder: blocks once when work is not in `LOGBOOK.md` | Ignoring the one block; any edit of the logbook counts |
| `guard-pr-draft` ¹ | hook | Before `gh pr create` or `gh pr ready` on a ticket with its folder: refuses without `--draft` or without the records of §7.6 | `gh api`, the web page; records the agent writes |
| `guard-push` ¹ | hook | Before a shell `git push` in mode `local`: asks the person (refuses where no prompt is possible) | The current branch is judged, not the one named; other commands that send |
| `guard-delegation-plan` ¹ | hook | Before an `Agent` call to a workflow subagent on a ticket branch: refuses without an approved plan | Other agent types; the model is not checked |
| `guard-fresh-session` ¹ (with `record-fresh-session`, which only records) | hook | Before `SendMessage` to a recorded `executor` or `antagonist`: refuses | Other agent types; editable records |
| `guard-secrets` | hook | Before a shell command that would print a secret: refuses | Many other programs and indirect forms |
| `guard-destructive` | hook | Before a destructive shell command: refuses deleting from the filesystem root, asks for others | Other wrappers and quoted or indirect forms |
| `protect-authorship` | hook | Before a shell `git commit` that carries an AI co-author trailer: refuses | Messages from a file or editor |
| `graph-hint` | guidance | Before the first `Grep` or `Glob` of a session, when a code graph exists | Never blocks |
| `code-review-graph-update`, `code-review-graph-stop` | none | After a tool call, or at the end of a turn: refresh the code graph | Never block |
| `skills-project`, `skills-project-session` | none | After a `skills add` command, or at session start: copy missing skills into `.claude/skills/` | Never block |

¹ Workflow hook: it acts only with `workflow.enabled`, runs `maestro guard`, and lets the action through with a warning when `maestro` is missing or the call fails.

---

## 9. Spec decision history

| # | Decision | Motivation |
|---|---|---|
| D1 | Formalize the flow as a portable, project-independent kit (7 phases) | The process cannot depend on the skills, MCPs or commands of a specific environment (revised in D10: executed only by Claude Code) |
| D2 | Add `METHODOLOGY.md` right below `ARCHITECTURE.md` | Method justifications got lost in the LOGBOOK |
| D3 | Antagonist with a 9-criteria matrix (§5.4) + max. 3 rounds + human gate | Avoid self-approval by an LLM playing both roles |
| D4 | Workflow rules in `CLAUDE.md` (which may import `AGENTS.md`) | A single source of rules for Claude Code (revised in D10) |
| D5 | `MODE=FULL` vs `MODE=LOCAL` | Phases 5–6 depend on remote CI/CD, which not every project has |
| D6 | Test data hierarchy (real → canonical from the schema) | "Real data only" gets stuck in greenfield projects |
| D7 | Mandatory Cold Start | The LOGBOOK is only useful if reading it is enforced |
| D8 | Anti-truncation directive in the prompt | Many deliverables in one answer lead to truncated output |
| D9 | `ADR.md` → `adr/` subfolder with atomic ADRs and status *(the location was later amended by ADR 0020; see §5.3)* | A ticket may have several precise and independent decisions |
| D10 | Claude-only: Claude Code is the only agent tool and model source | The previous orchestration (dynamic teams, wider delegation, model recommendation) tried everything at once; the scope is now Claude Code |
| D11 | 3 agents (Maestro, Executor, Antagonist), clean session per delegation, only the Maestro has memory and talks to the human | Clean context avoids inherited bias and self-approval; the role of producing Wiki, ADRs and plan becomes the Executor's work, recorded by the Maestro |
| D12 | `AUDIT.md` + `delegations/`; the Maestro writes them | The Antagonist is read-only; the memory the agents do not have needs to be recorded |
| D13 | Status front matter in `INDEX.md` (`DRAFT → … → DONE`, `BLOCKED`) | Task state readable by machine and by human; only the human approves `ANALYSIS → APPROVED` |
| D14 | Sentinel without a daemon (part of `ticket-verify` + guide, scheduled with `/loop` or a scheduled task) | Avoid a permanent process; each run is a new session |
| D15 | Deterministic registration of the agents via `config.yaml` → `.claude/agents/`: the three defaults, or the maestro and the `maestro.subagents` list, which replaces the other two entirely ([ADR 0021](../adr/0021-subagent-list-replaces-defaults.md)) | Reproducible model and tools per agent, with checksum and divergence detection |
| D16 | Maestro as the **main agent** (`claude --agent maestro`), activated by explicit flag; do not define `"agent"` in `.claude/settings.json` | The restriction on whom the agent may delegate to only applies to the main agent (to be verified, L11/L12), and only it can talk to the human; the explicit flag does not hijack ordinary sessions |
| D17 | Cheapest possible model per subagent (defaults `executor: sonnet`, `antagonist: sonnet`, `maestro: inherit`) and an **orchestration plan** with an escalation table, approved by the human before any delegation | Control cost: a larger model only at the human's explicit request; the approved plan is recorded in `AUDIT.md`; `guard-delegation-plan` enforces the record in part ([ADR 0024](../adr/0024-delegation-needs-recorded-plan.md)), and `ticket check` (`D1`) and `doctor` check the recorded plan and the declared models ([ADR 0029](../adr/0029-ticket-check-judges-plan-and-model.md)) |

**Correspondence with the design.** This spec uses **one** scheme, `D1…D17`. The design (`D-N`) appears only in the table below.

| Spec | Design | Decision |
|---|---|---|
| D10 | D-10 | Claude-only; Claude Code is the only agent tool and model source |
| D11 | D-6, D-7 | Three agents; loop orchestrated by the Maestro; clean session; only the Maestro has memory |
| D12 | D-3, D-8 | `AUDIT.md` and `delegations/`, written by the Maestro; the Wiki accepts extra pages listed in `INDEX.md` |
| D13 | D-4 | Status front matter in `INDEX.md` |
| D14 | D-5 | Sentinel without a daemon |
| D15 | D-9 | Deterministic registration of the agents via `config.yaml` |
| D16 | D-11 | Maestro as the main agent, by explicit flag |
| D17 | D-12 | Cheapest model and orchestration plan approved by the human |

---

## 10. Gaps and open points

Things the conversation **did not resolve**, listed for the next analysis step. They are not corrections.

| # | Gap | Why it matters |
|---|---|---|
| L1 | *Merged into L5:* the kit lives in Maestro (what is enforced today: [`enforcement-matrix.md`](enforcement-matrix.md)); what is still missing is in L5. | — |
| L2 | **Impact metrics** (cycle time, defect rate, review effort) have no definition or way of being measured. | Without measuring, there is no way to know whether the flow works |
| L3 | **Cost of the flow in `MODE=LOCAL`**: 10 docs + up to 3 adversarial rounds + TDD with Testcontainers + demonstration. Never sized. | Risk of the flow being too heavy for small tasks |
| L4 | *Removed: it concerned an appendix of the source document that is not copied into this repository.* | — |
| L5 | *Partly resolved:* `setup` delivers agents, skills, templates and runbooks; the bootstrap script `scripts/init-agent-env.sh` (§5.1) does not exist, and what is enforced today is in [`enforcement-matrix.md`](enforcement-matrix.md). | Spec ≠ finished tool |
| L6 | "Wayfinder" only has an operational definition (the block); its origin and the expected behavior when producing it are not specified; the Wayfinder is delivered by the Maestro (the Executor, at most, provides input). | Ambiguity for whoever implements it |
| L7 | *Removed: out of scope (Claude-only design, D10).* | — |
| L8 | *Resolved:* `CHANGES_REQUIRED` and `ESCALATE_TO_HUMAN` are now part of the Antagonist's contract (§5.4). | Determinism of the loop |
| L9 | *Resolved (D14):* the Sentinel is a skill + guide, no daemon, scheduled with `/loop` or a Claude Code scheduled task. The procedure is in `ticket-verify` and in the [operating guide](operating-guide.md#scheduling-the-sentinel). | Implementation |
| L10 | **Reach of the `guard-fresh-session` hook** (§7.9; the only gap about it): it is feasible and delivered for `SendMessage` to a recorded `executor` or `antagonist`. Still to be verified: a person messaging a subagent from the interface, IDs after `claude --resume`, and the workflow, team and fork paths. Other agent types, including those of `maestro.subagents`, are not covered. | Enforcement of context isolation (RNF-13) |
| L11 | **To be verified against the installed Claude Code:** default models (`sonnet`/`haiku`/`inherit`) and aliases; exact tool names (`Read`, `Grep`, `Glob`, `Bash`, `Agent(...)`); the `guard-fresh-session` hook (handled only in L10); `omitClaudeMd: true` in `executor`/`antagonist` and the absence of `memory`; `Agent(executor, antagonist)` and `AskUserQuestion` in the `maestro`'s `tools`; `Bash` in the `antagonist`'s `tools`; and whether any mechanism can keep the Antagonist read-only when running `Verification` (none is delivered for `Bash`, §5.11). | Avoid a nonexistent name in the agent registry (§5.11) and enforcement that is only apparent |
| L12 | *Decided (D16):* the Maestro is the main agent (`claude --agent maestro`). To be verified: that `Agent(executor, antagonist)` restricts delegation in the main agent. `guard-fresh-session` is delivered, with the limits of L10. | Defines where the Maestro's rules actually take effect |
| L13 | *Resolved:* a skip or override is a row under `## Skips and overrides` in `AUDIT.md` whose "Skip or override" cell starts with `skip` or `override` and the delivery, with its reason (§7.6). | `guard-pr-draft` recognizes the record deterministically; the planned check is to do the same |
| L14 | **ADR number collisions:** ADR numbers form one sequential series (§5.3) while tickets work in parallel worktrees, and no rule says how a collision is detected or who renumbers. | Two tickets can take the same number |
