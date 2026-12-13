# Workflow rules

Shared by `ticket-init`, `ticket-analyze`, `ticket-tdd`, `ticket-verify` and `delegate`. The Maestro conducts all five; it is the only one that talks to the human.

## Project settings

Take these from the `workflow` block of `.maestro/config.yaml` and apply them yourself; an absent or invalid key means its default.

| Key | Default | Meaning |
|---|---|---|
| `workflow.mode` | `local` | `full` or `local`: the mode `ticket-init` offers; the human decides |
| `workflow.docs.root` | `docs` | `<docs-root>`: a ticket's wiki is `<docs-root>/tickets/<ticket-id>/` (the template is `<docs-root>/tickets/_template/`) |
| `workflow.docs.adr` | `docs/adr` | `<adr-dir>`: where ADRs live |
| `workflow.ticket.pattern` | `^[A-Z][A-Z0-9]*(-[A-Z0-9]+)*-[0-9]+$` | regular expression a ticket id matches |
| `workflow.ticket.branch_prefix` | `feat/` | `<branch-prefix>`: the ticket branch is `<branch-prefix><ticket-id>` (may be empty) |
| `workflow.ticket.split_prs` | `false` | `false`: one PR per ticket; `true`: it may be split into sequential PRs, one per phase |
| `workflow.antagonist.mandatory` | `true` | see Antagonist |

`executor` and `antagonist` are roles. A project may name its subagents differently (`maestro.subagents`): delegate to one that fills the role.

## Always

- **Cold Start first.** Before acting on an existing task, read in this order: `INDEX.md`, `LOGBOOK.md`, `adr/000-index.md` and the active ADRs, `FINDINGS.md`, `AUDIT.md`, `delegations/` (all under `<docs-root>/tickets/<ticket-id>/`).
- **Nothing outside the scope.** Never fix, refactor or improve it: record it in `FINDINGS.md` and classify it. A `BLOCKER` stops the work: record it in `FINDINGS.md` and `LOGBOOK.md`, set `status: BLOCKED`, tell the human and wait.
- **Status going back.** On `BLOCKED`, record the previous status in `LOGBOOK.md` and restore it only on the human's word. A contract found wrong after approval goes back to `status: ANALYSIS`, also on their word.
- **Runbooks.** A `how-to/` runbook still holding angle-bracket placeholders counts as missing: ask the human.
- **No step closes without updating the wiki.** What is not documented did not happen. `LOGBOOK.md` is append-only.
- **Each `LOGBOOK.md` entry says what it produced**, in one line: `- Records: <path>, <path>` (repository-relative paths of existing files) or `- Records: none: <reason>`. A wrong or moved path is corrected by appending a new `Records:` line to the same entry: the last one counts. Create the documents with `maestro docs new <kind> <slug> [--ticket <ticket-id>]`, then list them: `brainstorm` at the end of a grilling or exploration that explored options, `discussion` for a conversation with a decision that becomes no ADR, `rfc` for a proposal that may become an ADR, `prd` during the `ticket-init` of a new task, `issue` for a finding marked "new ticket: yes" (the finding cites that file or the tracker number). `ticket check` and `stop-logbook` report a missing field.
- **Never display secrets.** They live in `.env` or `.zshrc`; write `${VAR}` in commands and never read or print a value, in the terminal or in the wiki.
- **Records belong to the Maestro:** `delegations/`, `AUDIT.md`, `LOGBOOK.md` and the `status` and `updated` fields of `INDEX.md`.
- **Gates are binary.** Never advance on "looks ok".

## Commits

- When a step closes, the Maestro commits code and wiki on the ticket branch, unless the project's own instructions say otherwise.
- Push and open the draft PR only in `full` mode, after telling the human. Once it is open, commit and push after the evidence and verdict are recorded and after each review round: nothing is left uncommitted or unpushed when the PR leaves draft or is merged.
- Never commit or push to the default branch.
- Records written after the merge get a PR of their own, even with `split_prs` `false`. Once the merge is confirmed and there are such records, the Maestro creates the branch `chore/<ticket-id>-records` from the up-to-date default branch, in a worktree of its own (path agreed with the human; it has no `.env`), and commits them there; each Sentinel run commits its own. When the ticket is `DONE` and any Sentinel has stopped, the Maestro pushes the branch and opens its PR, which the human approves (`local`: no push or PR, the human merges it).

## Transition

A transition is the merge of a ticket's PR, or of a phase's PR where `workflow.ticket.split_prs` is `true`. In `local` mode there is no PR: the transition is the human's confirmation that the work is delivered, and the work counts as merged only when the ticket branch is contained in the default branch (`git merge-base --is-ancestor <ticket-branch> <default>` exits 0); otherwise ask.

- Remove the old worktree directly only when all hold: the merge is confirmed; the tree is clean; no commit is unpushed (not applicable with no remote); no ignored file such as `.env` exists only there (`git status --ignored`); nothing scheduled still uses it. Otherwise ask.
- Create the next worktree only when the next ticket or phase is already agreed, from the up-to-date default branch.
- Give the command for the next session: `claude --agent maestro`, without `--continue`.

## Documentation conventions

- Wiki style: `INDEX.md` links and describes every page (a page outside it does not exist); one concern per page; no noise.
- Reading order: context and problem, requirements, contracts, design, details, decisions, gaps.
- SVG in a separate `visuals/` file for design and the big picture; short inline Mermaid for processes, sequences and decisions.
- Evidence in full: decisions in ADRs, findings in `FINDINGS.md`, actions in `LOGBOOK.md`.
- Language: the repository's, as set in `.maestro/config.yaml`.

## ADR format

This format prevails over the one in the `domain-modeling` skill.

- One decision per file, `<adr-dir>/NNNN-<slug>.md`, one number series for the whole project. `<docs-root>/tickets/<ticket-id>/adr/` holds only `000-index.md`, which links the ticket's ADRs.
- Status: `PROPOSED | ACCEPTED | REJECTED | SUPERSEDED`.
- Six fields (format file: `<docs-root>/tickets/_template/adr/0001-decision-template.md`): Context; Options evaluated; Decision (one verifiable sentence); Consequences / trade-offs; Validation criteria; Contracts and payloads (complete and real, or `Not applicable` with the reason).

## Antagonist

- **Mandatory by default.** It is optional only when `workflow.antagonist.mandatory` is `false`. Mandatory but no antagonist subagent available: stop and tell the human.
- Read-only. Enforced only this far: editing tools are refused when the agent files are generated; `Bash` can still write; MCP tool names are not checked; a hand-edited agent file is kept. It reads only the artifact and the criteria, never `delegations/NNN-executor-*` or `AUDIT.md`.
- It returns `PASS | WARN | FAIL` with evidence for each of 9 criteria, then `VERDICT: APPROVED | CHANGES_REQUIRED | ESCALATE_TO_HUMAN`. `FAIL` only for an unmet contract item or a reproduced critical finding; `WARN` is a suggestion that blocks nothing and the human decides whether to treat it. `APPROVED` with no `FAIL`.
- The Maestro records every verdict in `AUDIT.md` (one `## Round N` section naming the delivery) and decides. At most 3 rounds per delivery since its last approved round, then `ESCALATE_TO_HUMAN`.
- A mandatory verdict cannot be overridden.
- **Only when optional:** it runs on risk, ambiguity or the human's request, and never when the project has no antagonist subagent. If skipped, human approval alone closes the gate. The human may also override any verdict. Record each skip or override, with its reason, under "Skips and overrides" in `AUDIT.md`.

## Closing a session or a phase

End your answer with these two, in this order. `maestro ticket status` prints both (facts from `INDEX.md`, git and `PROGRESS.yaml`, the prompt from the block of `NEXT-SESSION.md`): write the prompt block, run it, paste its output and add only the decision text (state, gaps, next steps). The formats below are what it prints and the fallback when the ticket folder has no `PROGRESS.yaml`.

1. The Wayfinder block:

```markdown
## Wayfinder
**State:** <current checkpoint in 1-2 sentences>
**Gaps / risks:** <what is missing, what can go wrong, dependencies>
**Next steps:**
1. <concrete step> [Recommended]
2. <concrete step>
3. <concrete step (optional)>
```

2. The next-session prompt, which a fresh session can run without this chat:

```text
Ticket: <ticket-id>
Worktree: <absolute path>
State: <status, mode and where the work stopped>
Read first: <Cold Start files under <docs-root>/tickets/<ticket-id>/, plus any other file needed>
Next action: <the recommended step, naming the skill to use>
```
