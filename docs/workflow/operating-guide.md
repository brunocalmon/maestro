# Operating guide

[← Back to the docs](../README.md)

How to use the kit: install it, set up a project, take a ticket from start to
close, and schedule the Sentinel. Reference pages: [ticket commands](ticket-commands.md),
[task life cycle](task-life-cycle.md), [enforcement matrix](enforcement-matrix.md),
[spec](spec.md).

The commands were run on 2026-12-12 with version 2.1.113, on Linux, in temporary
git repositories with a temporary `HOME` and a local bare repository as `origin`.
What needs GitHub, a live agent session or a real push to a server is marked
**(not run)**.

## Contents

- [Install](#install)
- [Walkthrough: an empty project](#walkthrough-an-empty-project)
- [Walkthrough: an existing project](#walkthrough-an-existing-project)
- [Working with the maestro](#working-with-the-maestro)
- [How the Maestro delegates](#how-the-maestro-delegates)
- [The commands a person needs](#the-commands-a-person-needs)
- [Scheduling the Sentinel](#scheduling-the-sentinel)
- [Known limits](#known-limits)

## Install

The package is private and not published, so it is built from a clone. It needs
Node 20 or later and `git`. Only Claude Code is supported.

```sh
git clone <repository> ~/maestro-kit      # from GitHub (not run; a local clone was used)
cd ~/maestro-kit
npm ci
npm run build
ln -s ~/maestro-kit/dist/cli.js ~/.local/bin/maestro
maestro version
```

- `~/.local/bin` must be on `PATH`. `npm link` in the clone is the usual
  alternative to the link **(not run)**.
- Install from a clone that stays where it is: `setup` records its path in the
  hooks it writes.

## Walkthrough: an empty project

The ticket id `DEMO-1` and the alias `example` are examples.

### 1. Set up

```sh
mkdir ~/empty && cd ~/empty
git init -b main
maestro setup --target claude-code --alias example
```

`setup` asks for approval on a terminal. Without a terminal it reads
`{"approved": true}` from standard input; that form was the one run:

```sh
echo '{"approved": true}' | maestro setup --target claude-code --alias example
```

- `--target claude-code` is needed when the project has no `.claude/` folder yet.
  Without it, `setup` writes nothing and exits 1.
- `--alias` is the author name `maestro docs new` records.
- It writes hooks and `.claude/settings.json`, the agents `maestro`, `executor`
  and `antagonist`, the skills (downloading some from the network),
  `.maestro/config.yaml`, `AGENTS.md`, `CLAUDE.md`, `how-to/` runbooks and the
  `docs/` layout with the ticket templates.
- Running it again keeps what is configured. It was run a second time and kept
  the alias, the skills and the edited config.

Fill the placeholders of `how-to/` with your project's commands. The skills ask
you when a runbook is missing or still has placeholders.

In a Claude Code session, run `/setup-matt-pocock-skills` once, as `setup` asks
**(not run)**.

### 2. Turn the workflow on and commit the kit

The workflow hooks do nothing until `workflow.enabled` is `true`. Edit
`.maestro/config.yaml`:

```yaml
workflow:
  enabled: true
  mode: local      # or full: draft PR, CI, deploy, Sentinel
```

`guard-secrets`, `guard-destructive` and `protect-authorship` act whether or not
the workflow is on.

Commit everything `setup` wrote, `skills-lock.json` included, in your own
terminal: with the workflow on, the hooks refuse an agent's commit on `main`.
A new worktree only has what is committed. A task needs an `origin` with the
same `main`:

```sh
git add -A
git commit -m "add the maestro kit"
git init --bare ~/empty-origin.git          # stands for your server
git remote add origin ~/empty-origin.git
git push origin main
maestro doctor
```

`doctor` exits 0 here with one warning until `/setup-matt-pocock-skills` has added
the `## Agent skills` section to `AGENTS.md`.

### 3. Open a task

In the primary repository:

```sh
maestro task open --branch feat/DEMO-1 --worktree ~/empty-DEMO-1 \
  --verify "git ls-files docs/tickets/README.md"
cd ~/empty-DEMO-1
```

- The verify command must pass on `main` before the worktree is created. Without
  `--verify`, `npm run verify` is used when `package.json` has that script; an
  empty project has none, so it must be given. The command above is a stand-in
  that always passes: use your real checks.
- The branch is `ticket.branch_prefix` plus a ticket id matching `ticket.pattern`
  (defaults: `feat/` and ids like `DEMO-1`).

### 4. Start the ticket

In the worktree:

```sh
maestro ticket init --ticket DEMO-1 --mode local
maestro ticket status
```

`init` creates `docs/tickets/DEMO-1/` from the templates, with status `DRAFT`.
`status` prints where the ticket is and the prompt for the next session; a new
ticket has no prompt yet.

The statuses are `DRAFT`, `ANALYSIS`, `APPROVED`, `IMPLEMENTING`, `VERIFYING`,
`DONE` and `BLOCKED`, in the front matter of `INDEX.md`. **Only you move
`ANALYSIS` to `APPROVED`.** With the workflow on, the file tools are refused on
the ticket branch outside `docs/` and `how-to/` until then; shell writes are not
(see the [enforcement matrix](enforcement-matrix.md)).

### 5. Work, record and check

```sh
maestro docs new brainstorm demo-topic --ticket DEMO-1
maestro docs new discussion demo-topic --ticket DEMO-1
maestro docs new prd demo-topic --ticket DEMO-1
maestro docs new rfc demo-topic --ticket DEMO-1
maestro docs new issue demo-topic --ticket DEMO-1
maestro docs status
maestro task tmp new --branch feat/DEMO-1
maestro ticket progress set --phase 1 --category build --status done
maestro ticket check
```

Create only the documents the work needs. `task tmp new` prints a temporary
directory as its last line; `task close` removes it.

`progress set` records a phase in `PROGRESS.yaml`. The check warns (`L1`) until
`LOGBOOK.md` mentions it too. Append a dated entry to
`docs/tickets/DEMO-1/LOGBOOK.md`, with a `Records:` line (the files the work
produced, or `none: <reason>`) and, in `local` mode, the delivery checklist:

```markdown
## 2026-12-12 10:00 — phase 1 build done

- Records: docs/prds/demo-topic.md, docs/rfcs/demo-topic.md

## Delivery checklist

- [x] the demo records exist — `maestro docs status` lists them
```

Then set `status: DONE` in `INDEX.md`, run `maestro ticket check` again and fix
every `FAIL`.

### 6. Merge and close

```sh
git add -A
git commit -m "DEMO-1: records"
cd ~/empty
git merge --no-ff feat/DEMO-1
git push origin main
maestro task close --branch feat/DEMO-1 --worktree ~/empty-DEMO-1 \
  --verify "git ls-files docs/tickets/README.md"
```

- `close` removes the worktree and the branch only after the branch is merged
  into `origin/main` and verify passes there. Run before the merge, it stops at
  `F1` and removes nothing.
- It refuses while the worktree has ignored files (for example `node_modules`).
  Name each disposable one with `--allow-ignored <path>`.
- A squash merge is refused (see [task life cycle](task-life-cycle.md)).
- Here the merge is local and the push goes to the bare repository. On GitHub,
  open a draft pull request and merge it there instead
  (`gh pr create --draft`, `gh pr ready`) **(not run)**.

## Walkthrough: an existing project

The example project already has code, a `package.json` with a `verify` script,
its own `CLAUDE.md`, an empty `.claude/` folder, a `findings/` folder, an old
ticket folder `docs/DEMO-7/` and an `origin`.

### 1. Set up and commit

```sh
cd ~/existing
maestro setup            # asks for approval; run as: echo '{"approved": true}' | maestro setup
git add -A
git commit -m "add the maestro kit"
```

- Without a `.claude/` folder, add `--target claude-code`.
- Your `CLAUDE.md` text is kept and a block that imports `AGENTS.md` is added;
  `.gitignore` gets `.maestro/state/`.
- With an old docs layout, `setup` does not create the `docs/` skeleton and says
  to migrate.

### 2. Migrate the old layout

```sh
maestro docs migrate --dry-run
maestro docs migrate
git add -A
git commit -m "move docs into the maestro layout"
```

Read the dry run first. `migrate` needs a clean tree (it stops at `M1`
otherwise), moves folders with `git mv` and rewrites the links to them.

### 3. Adopt an old ticket

An old ticket folder needs front matter at the top of its `INDEX.md`, written by
you:

```markdown
---
ticket: DEMO-7
mode: local
status: DRAFT
updated: 2026-12-12
---
```

```sh
maestro ticket init --ticket DEMO-7 --adopt
cp docs/tickets/_template/LOGBOOK.md docs/tickets/DEMO-7/LOGBOOK.md
maestro ticket check --ticket DEMO-7
```

`--adopt` adds `PROGRESS.yaml` and `NEXT-SESSION.md`. It does not create
`LOGBOOK.md`, which the check requires, so copy it from the template when the
folder has none. The check also fails (`C1`, `C10`) until every other page of
`docs/tickets/_template/` is in the folder and each page is linked by `INDEX.md`;
copy what is missing and list it.

### 4. Turn the workflow on and run a ticket

Set `workflow.enabled: true` in `.maestro/config.yaml`, then, in your own
terminal:

```sh
git add -A
git commit -m "turn the maestro workflow on"
git push origin main
maestro task open --branch feat/DEMO-8 --worktree ~/existing-DEMO-8
cd ~/existing-DEMO-8
maestro ticket init --ticket DEMO-8 --mode local
maestro ticket status
maestro ticket progress set --phase 1 --category build --status done
```

No `--verify` is needed: the project has `npm run verify`. Then, as above, write
the `LOGBOOK.md` entry (`- Records: none: walkthrough only` when the work produced
no record) and the delivery checklist, set `status: DONE`, and finish:

```sh
maestro ticket check
git add -A
git commit -m "DEMO-8: records"
cd ~/existing
git merge --no-ff feat/DEMO-8
git push origin main
maestro task close --branch feat/DEMO-8 --worktree ~/existing-DEMO-8
```

## Working with the maestro

The walkthroughs run the commands by hand. In daily use the maestro runs them and
the skills; you answer, decide and approve. Start a session in the project (or in
the ticket worktree) **(not run)**:

```sh
claude --agent maestro
```

| Skill | When |
| --- | --- |
| `ticket-init` | A ticket is brought in: worktree, branch, wiki, mode, Cold Start, questions |
| `ticket-analyze` | Wiki and decisions written and audited; you approve |
| `ticket-tdd` | After `APPROVED`: failing test first, then the change |
| `ticket-verify` | Verification, delivery, Sentinel and closing |
| `delegate` | Every hand-off to the executor or the antagonist |

The skills are instructions to the agent. Only the hooks listed in the
[enforcement matrix](enforcement-matrix.md) stop anything, each with the limits
listed there.

## How the Maestro delegates

This describes the `delegate` skill, the workflow rules and agent definitions that
`setup` installs, the `agents` block of `.maestro/config.yaml` and the hooks. No
live session was run to write it.

### Roles

- **maestro**: the main agent. Talks to you, plans, decides and keeps the
  records.
- **executor**: does one briefed task.
- **antagonist**: reviews a result adversarially. Its definition has no editing
  tools, but `Bash` can still write.

### The approved orchestration plan

Before any delegation, the maestro reads the `## Orchestration plan` section of
the ticket's `AUDIT.md`. Without one, it shows you this table and waits:

```markdown
| Agent | Task | Stipulated context | Chosen model | Recommended model | Justification |
```

Your decision is recorded there with its date. One approval covers a task; the
maestro asks again when the model or the cost changes. With the workflow on, the
`guard-delegation-plan` hook refuses a call to `executor` or `antagonist` on a
ticket branch until the plan is recorded as approved. It does not compare the
call with the rows or check the model, and other agent types are not covered.

After the fact, `maestro ticket check` fails (`D1`) when the ticket has a
delegation record and no approved plan, or when an agent declares a model above
the factory default of its role and no approved plan has a row for that role and
model. `maestro doctor` reports the same on a ticket branch with the workflow on.
The rules are in [ticket commands](ticket-commands.md).

### Profiles and how a model is chosen

The `agents` block of `.maestro/config.yaml` defines each agent's description,
model, tools and whether it is enabled. The defaults are:

| Agent | Model | Tools |
| --- | --- | --- |
| maestro | `inherit` | `Agent(executor, antagonist)`, `AskUserQuestion`, `Read`, `Edit`, `Write`, `Bash`, `Grep`, `Glob`, `Skill` |
| executor | `sonnet` | `Read`, `Edit`, `Write`, `Bash`, `Grep`, `Glob` |
| antagonist | `sonnet` | `Read`, `Grep`, `Glob`, `Bash` |

`setup` writes them to `.claude/agents/`; run it again after changing the block. A
definition edited by hand is kept and `doctor` warns that it differs. A
`maestro.subagents` list in the config replaces the default subagents.

The model for a task is the cheapest one that can handle it (usually `haiku` or
`sonnet`). A larger one is used only when you ask for it explicitly. The maestro
states the recommended model in the table and why; you decide. Nothing checks the
model used in a call; `ticket check` judges the model an agent definition declares.

### The briefing

Each delegation gets `delegations/NNN-<role>-brief.md`, copied from
`docs/tickets/_template/delegations/briefing.md`, with seven sections: Role,
Task, Acceptance criteria, Context, Constraints, Verification, Expected output.

- It must be enough on its own: the agent knows nothing else about the session.
- Constraints list the outward actions allowed (push, pull request, comment,
  deploy). Unlisted ones are not allowed.
- Temporary files go in a directory from `maestro task tmp new --branch <branch>`.
  Anything that is evidence is kept in the repository.
- The antagonist's Context points only to the artifact, with nine criteria and
  read-only verification commands. It does not get the executor's reasoning.

### Clean sessions

Every delegation is a new session. An executor or antagonist session is never
resumed or sent a message; a correction is a new briefing. With the workflow on,
`guard-fresh-session` refuses `SendMessage` to an `executor` or `antagonist` of
the same session. It is partial: other agent types are not covered.

### What is recorded where

All paths are under `docs/tickets/<id>/`. The maestro writes `delegations/`,
`AUDIT.md`, `LOGBOOK.md` and the status in `INDEX.md`.

| What | Where |
| --- | --- |
| Plan, your approval, verdicts, skips and overrides | `AUDIT.md` |
| Briefing and result of each delegation | `delegations/NNN-<role>-brief.md`, `NNN-<role>-result.md` |
| What happened, evidence, `Records:` line, delivery checklist | `LOGBOOK.md` |
| Problems found outside the task's scope | `FINDINGS.md` |
| Questions and answers | `QUESTIONS.md` |
| Decisions | `adr/` under the ticket, or the project's ADR folder |
| Phase progress (a cache of the logbook) | `PROGRESS.yaml` |
| Prompt for the next session | `NEXT-SESSION.md` |

After recording a result, the maestro runs `maestro task tmp clean`. A session or
phase closes with the Wayfinder block and the next-session prompt, which
`maestro ticket status` prints.

### Verdicts and rounds

The antagonist marks each of the nine criteria `PASS`, `WARN` or `FAIL` and ends
with `VERDICT: APPROVED`, `CHANGES_REQUIRED` or `ESCALATE_TO_HUMAN`.
`FAIL` only for an unmet contract item or a reproduced critical finding; `WARN` is a suggestion that blocks nothing and the human decides whether to treat it. `APPROVED` with no `FAIL`.
`APPROVED`
needs nine `PASS`. The maestro records it in `AUDIT.md` as
`## Round N — <delivery>` (analysis, implementation or verification).

- Rounds are numbered across the ticket. A delivery gets at most three since its
  last approved round, then it goes to you.
- The antagonist is mandatory by default, and a mandatory verdict cannot be
  overridden. With `workflow.antagonist.mandatory: false` you may skip it or
  override it, and the maestro records that under `## Skips and overrides`.

Apart from the hooks named above and `gh pr ready` (refused by `guard-pr-draft`
without the records of the [spec](spec.md)), `maestro ticket check` judges what
is written, when it is run: `C6` the rounds of `AUDIT.md`, their limit and the
approved verdict that an approved or later status needs; `C11` that each briefing
has a result; `C12` the seven sections of a briefing; `C13` the criteria and
verdict of an antagonist result. Nothing proves that the antagonist ran or who
gave a verdict. The rest of this section is instruction.

## The commands a person needs

| Command | Purpose |
| --- | --- |
| `maestro setup [--target claude-code] [--alias <name>]` | Install or refresh the kit in a project |
| `maestro doctor` | Report missing or edited parts; on a ticket branch with the workflow on, also the `ticket check` findings |
| `maestro docs init` | Create the missing folders and pages of the docs layout |
| `maestro docs new brainstorm\|discussion\|prd\|rfc\|issue <topic> [--ticket <id>]` | New document with the right name and front matter |
| `maestro docs status` | List the documents and their status |
| `maestro docs migrate [--dry-run]` | Move an old layout into the current one |
| `maestro task open`, `task close` | Open and close a task's worktree and branch |
| `maestro task tmp new [--label <name> \| --branch <name>]`, `tmp clean` | Temporary directories |
| `maestro ticket init`, `status`, `progress set`, `check` | The ticket wiki |

`maestro docs`, `maestro task` and `maestro ticket` with `--help` list the
options.

## Scheduling the Sentinel

The Sentinel is for `full` mode only: after the merge, a check every 15 minutes
that looks in staging or production for problems tied to the merge. There is no
daemon (ADR [0014](../adr/0014-sentinel-without-daemon.md)); you schedule it with
Claude Code. **Nothing in this section was run**, and nothing schedules or checks
it for you.

1. After the merge, the maestro creates the branch `chore/<ticket-id>-records`
   and its worktree.
2. Make sure `how-to/<environment>.md` says how to read health and logs.
3. Create a Claude Code scheduled task, every 15 minutes, with a new session on
   each run. `/loop` repeats inside one session, so use it only if each iteration
   starts a fresh one.
4. Give it this prompt, filled in:

```text
Sentinel run for <ticket-id>, merge <commit>. Worktree on branch chore/<ticket-id>-records: <absolute path>.
Do the Cold Start on <docs-root>/tickets/<ticket-id>/. Using how-to/<environment>.md, read STG/PROD health and logs
since the last run. Change nothing in STG/PROD or in the code. Never print secrets. Append the result to LOGBOOK.md; record any
anomaly in FINDINGS.md and tell the human. Commit these records on that branch; do not push.
```

5. Decide when it stops, and remove the scheduled task then.

## Known limits

- Only Claude Code is supported; outside it `setup` writes nothing and says so
  ([FIND-INT-075](../findings/archived/FIND-INT-075-setup-outside-claude-code-exits-zero-silently.md)).
- `skills-lock.json` records which skills the kit installed. Commit it: a clone or
  worktree without it makes `setup` treat the installed skills as your own
  ([FIND-INT-081](../findings/internal/FIND-INT-081-a-fresh-worktree-loses-skill-ownership.md)). In the kit's own
  repository the file is ignored by git, so do not run `setup` in a worktree that
  lacks it.
- The versioned `.maestro/hooks/*.sh` and `.maestro/approved-commands.json` hold
  the absolute path of the CLI that ran `setup`
  ([FIND-INT-082](../findings/internal/FIND-INT-082-hook-scripts-hold-an-absolute-cli-path.md)). Run `setup` from the
  installed, permanent copy, not from a temporary worktree of the kit. On a
  machine where that path does not exist, `maestro` must be on `PATH`, or the
  workflow hooks allow the action with a warning.
- `ticket check` (step `D1`) and `doctor` judge the orchestration plan and the
  model each agent of the project declares, not the model passed in one call, and
  they see a delegation only by its record in `delegations/`. The `C` steps judge
  the form of the recorded verdicts and briefings, not what they say.
- The hooks are partial. Read their limits in the
  [enforcement matrix](enforcement-matrix.md) before relying on one.
