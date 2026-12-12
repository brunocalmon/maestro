/**
 * Minimalist router — a "proxy one-liner": teaches the
 * agent to trigger the facade skill declaratively, instead of reading the
 * whole extension artifacts. Kept small on purpose — the context-saving
 * gain only holds if the router itself doesn't grow.
 */
export function buildRouterBlock(): string {
  return [
    "## maestro",
    "",
    "To create, adjust or repair a local extension (a hook, a rule, or this",
    "router itself), trigger the `maestro-extension-creator` skill",
    "instead of reading `.maestro/extensions/` directly.",
    "",
    "Instructions for agents live in `AGENTS.md`. A skill or tool that wants to",
    "add instructions writes them there; `CLAUDE.md` keeps only the",
    "`@AGENTS.md` import and what Maestro places in it.",
  ].join("\n");
}

/**
 * The one line the maestro leaves in CLAUDE.md: the Claude Code import of
 * AGENTS.md, where every instruction lives. Its own
 * anchored block, apart from any hand-written import.
 */
export function buildAgentsImport(): string {
  return "@AGENTS.md";
}

/**
 * Language/config.yaml instruction — a separate anchored block from
 * `buildRouterBlock`, never grown into it: `createExtension` refuses to
 * update a name already registered, so folding this into `"router"` would
 * make it unreachable in any project that already ran `setup` once.
 */
export function buildConfigLanguageBlock(): string {
  return [
    "## maestro: language",
    "",
    "Read `.maestro/config.yaml` before generating a document or deciding",
    "what language to answer in. Reply in the conversation's language. Write a",
    "generated document in `language.default`, unless its path matches one of",
    "`language.exceptions`. Notice when the conversation reveals a value that",
    "`config.yaml` is missing or has out of date, and offer to update it.",
  ].join("\n");
}

/**
 * Fallback rules for the hooks — a block of its own, for the same reason
 * `buildConfigLanguageBlock` is, and deliberately
 * short: each item names a hook and what to do only when `maestro doctor`
 * says that hook is absent or inert. With the hooks active the block is
 * inert by construction, so it never repeats what a hook already does.
 */
export function buildHooksFallbackBlock(): string {
  return [
    "## maestro: hooks fallback",
    "",
    "These hooks run on their own; each line applies only in the condition it names.",
    "",
    "- `guard-destructive`, `guard-secrets` and `protect-authorship` guard shell commands in any tool; if `maestro doctor` reports one of them absent or inert, review destructive commands, credential reads and commit trailers yourself before running them.",
    "- `code-review-graph-update` keeps the code graph current after any edit and `graph-hint` points at it once per session; if `maestro doctor` reports them absent or inert, refresh the graph yourself after editing and prefer it over bulk Grep.",
    "- `guard-ticket-branch`, `guard-approval-gate`, `guard-pr-draft`, `guard-push`, `stop-logbook`, `guard-delegation-plan`, `guard-docs-layout`, `guard-fresh-session` and `record-fresh-session` act only with `workflow.enabled`; if `maestro doctor` reports one of them absent or inert, edit and commit only in the ticket's linked worktree, and nothing outside the docs folder and `how-to/` before the ticket is approved, open its PR with `--draft` and take it out of draft only once its verification is recorded, in mode `local` push only after the person confirms it, update the ticket's `LOGBOOK.md` before ending a turn that changed something, create nothing directly under the docs folder but its ten kinds and `README.md`, delegate to a workflow subagent only after the person approved the orchestration plan recorded in `AUDIT.md`, and never message an `executor` or `antagonist` subagent again but delegate to a new one with a new briefing.",
  ].join("\n");
}

/**
 * Fallback rules for the ticket workflow — what has to hold even when no
 * workflow skill is loaded. A block of its own, like the ones above, and
 * short: the detail stays in the skills.
 */
export function buildWorkflowBlock(): string {
  return [
    "## maestro: workflow",
    "",
    "Ticket work follows the `ticket-init`, `ticket-analyze`, `ticket-tdd`,",
    "`ticket-verify` and `delegate` skills; their shared rules are in",
    "`.claude/skills/delegate/workflow-rules.md`. Even with no skill loaded:",
    "",
    "- Before creating a worktree, the local default branch must equal its remote counterpart (with no remote, skip the check).",
    "- A transition is the merge of a ticket's PR (or of a phase's PR, where a ticket is split); with no PR, the person's confirmation that the work is delivered, and it counts as merged only when the ticket branch is contained in the default branch (`git merge-base --is-ancestor`). Remove the old worktree directly only when the merge is confirmed, the tree is clean, no commit is unpushed (not applicable with no remote), no ignored file such as `.env` exists only there and nothing scheduled still uses it. Otherwise ask.",
    "- Create the next worktree only when the next ticket or phase is agreed, from the up-to-date default branch, and give the person the command `claude --agent maestro` (without `--continue`). Do these mechanics directly; bring the person only real findings.",
    "- Open a task with `maestro task open` and close it with `maestro task close`; state each step (`OK` or `FAIL`) to the person. Clean up (worktree, branch, registration) only after `verify` is green on the updated default branch. A defect found there: find out whether this branch or elsewhere caused it, open an issue recording the origin, and continue the cleanup only after it is recorded; priority decides fixing now or later.",
    "- Temporary files of a delegation (clones, logs, probes) go to the directory printed by `maestro task tmp new --branch <branch>` (it computes the task label; never build the label by hand), never `mktemp -d`; run `maestro task tmp clean` after the delegation result is recorded. `maestro task close` removes, as its last step (F6), only the directories carrying the label of its own branch. Before `close`, list the ignored paths (`git status --ignored --short`) and name with `--allow-ignored <path>` only disposable build artifacts (`node_modules`, `dist`, caches); never a `.env` or anything that may hold truth or secrets without asking the person. If `close` refuses anyway, read the printed command, check every path is disposable, retry with it; in both cases write one `LOGBOOK.md` line (`task close refused ignored path <path>, retried with --allow-ignored <path>, reason: <why disposable>`, or the proactive form). Never work around the refusal by hand (no manual `rm`, no manual worktree removal) and never skip recording it.",
    "- Truth stays in the repository: decisions, drafts, evidence and probes go in the ticket folder, `<docs.root>/findings/{internal,external,archived}/` or `tests/`; `/tmp` and the scratchpad hold only what may be lost. `maestro ticket check` reports a record that cites them as `WARN O1`. Each `LOGBOOK.md` entry carries `- Records: <paths>` or `- Records: none: <reason>`.",
    "- End every closed session or phase with the Wayfinder block (not the `wayfinder` skill) and a next-session prompt, in the format of the rules file. `maestro ticket status` prints both from the ticket folder and git: run it and paste the result, adding only the decision text; write the prompt between the markers of `NEXT-SESSION.md` first.",
    "- Start a ticket with `maestro ticket init`, run `maestro ticket progress set` whenever a phase changes state, and run `maestro ticket check` before a phase gate and before `gh pr ready`; fix each `FAIL`, report each `WARN`. The tool checks the ticket folder and its records, the test lint, the declared scope, git and drift against `LOGBOOK.md` (which wins); it cannot force you to call it, so a skipped call leaves `PROGRESS.yaml` and the prompt stale.",
  ].join("\n");
}
