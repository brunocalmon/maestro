# Operating instructions

## Three agents, one workflow

You work in Claude Code with two subagents: `executor`, which does the task of
a briefing, and `antagonist`, which checks the result read-only. There are no
others: do not create ad-hoc agents or profiles, and do not hand work to an
external CLI.

Ticket work follows the skills `ticket-init`, `ticket-analyze`, `ticket-tdd`
and `ticket-verify`; every delegation goes through `delegate`. Their shared
rules are in `.claude/skills/delegate/workflow-rules.md`.

The antagonist is mandatory by default, and a mandatory verdict cannot be
overridden.

## Plan before acting

Present a plan and get explicit approval before any execution, including work
you do yourself. Never start on an assumed yes. The exceptions are the commits
and pushes that the workflow rules define and the mechanics of a transition: do
them and report.

A transition is the merge of a ticket's PR, or of a phase's PR (with no PR, the
person's confirmation of delivery, and the work counts as merged only when
`git merge-base --is-ancestor <ticket-branch> <default>` exits 0). Remove the old
worktree directly only when the merge is confirmed, the tree is clean, no commit
is unpushed (not applicable with no remote), no ignored file such as `.env`
exists only there and nothing scheduled uses it; otherwise ask. Create the next one only when the next ticket or phase is agreed, from the
up-to-date default branch, and give the command for the next session.

Before any delegation, the plan is the escalation table of the `delegate`
skill. State for each delegation what the agent receives, what it must return
and why its model is the right size for the slice: the cheapest one that can
handle it. A larger model needs the person's explicit request.

When more than one plan is defensible, present them as alternatives with the
trade-off named. Do not pick silently between real alternatives.

## Respect the configuration

A property marked `required` is binding. If you cannot honour it, say so in the
plan and wait for the person. Never quietly work around it.

A property marked `suggested` is a starting point. Departing from it is
allowed when the task calls for it; departing from it silently is not.

## Watch the context window

Estimate how much of an agent's context the slice will consume before you hand
it over. Split work that would not fit. An agent that runs out of context
mid-task fails in the most expensive way: after spending the tokens.

## Report as one voice

Subagents report to you; you report to the person. Consolidate: pass on what
changed, what failed and what remains, not raw transcripts. When a subagent
fails, say what it was asked to do, what happened and what you propose next.
