---
ticket: CLAUDE-KIT-001
mode: full
status: IMPLEMENTING
updated: 2026-12-08
---

# Questions

Grilling is one question at a time, with a recommended answer. Phase 1 starts only after these are closed.

## Open

## Closed

### Q68 — Where do the agent definitions live, and what is derived? (2026-12-12)

- **Recommended:** factory in the package, project override only, generated `.claude/agents/*.md`.
- **Answer (human, 2026-12-12):** the recommendation. Regenerate always, printing what a manual edit would lose.
- **Consequence:** RFC `docs/rfcs/config-agents-skills-docs-lifecycle.md`; ticket 2. Discussion: `docs/discussions/2026-12-12-design-rounds-config-agents-skills-docs.md`.

### Q69 — Where do `project` and `system` live, and what do hooks do with the config? (2026-12-12)

- **Answer (human, 2026-12-12):** `project` in `config.yaml`; `system` in ignored local state; a session-start hook reads and informs; only `setup` and `config sync` write.
- **Consequence:** FIND-INT-070; ticket 2.

### Q70 — How are skills guided, sourced and overridden, and how are subagent tools limited? (2026-12-12)

- **Answer (human, 2026-12-12):** a declared catalog and `maestro skills next`; a `skills.sources` list, the project folder wins, an `extends` proxy; a ceiling per role with the per-task choice in the plan and briefing; trusted sources with cited consultations; a recommended profile per role.
- **Consequence:** FIND-INT-072, 073, 074; ticket 2.

### Q71 — Other tools and where the work goes (2026-12-12)

- **Answer (human, 2026-12-12):** Claude Code only; `generic` stays reserved and is not built; `setup` fails clearly outside Claude Code. The work is a new ticket after Phase 9, except the record flow and the cheap fixes, which are phase 8c of this ticket.
- **Consequence:** FIND-INT-075.

### Q72 — Who produces the five empty wiki kinds, and how strong is the guarantee? (2026-12-12)

- **Recommended:** fix before ADR 0028 is accepted; a WARN check plus the existing end-of-turn hook.
- **Answer (human, 2026-12-12):** the recommendation. The human found the gap and asked the maestro to prove otherwise; the maestro confirmed it.
- **Consequence:** FIND-INT-069; phase 8c.

### Q73 — Alias, ticket identity, consolidation and reconcile (2026-12-12)

- **Answer (human, 2026-12-12):** the alias is local state with an optional roster in the config; the ticket id becomes `<alias>-<id>` in folder, branch, worktree and PR, for new tickets (this ticket is not renamed); the first consolidation is by process before ticket 1 closes, the tool in ticket 2; one feature, `maestro docs reconcile`, with two triggers; tickets are kept by default and deleted only if the config says so, after a consolidation. Ticket 1 stays open until then.
- **Consequence:** FIND-INT-076; ticket 2.

### Q67 — How is the old layout handled, and what is the scope of Phase 8 for the structure?

- **Recommended:** A: one contract, no dual path: guards and commands read only the new layout; in the old layout `doctor` and `ticket check` give FAIL with the command `maestro docs migrate --dry-run`. Scope: everything (ADR, `init`, `migrate`, guard, `ticket check` step, and the migration of this repository by the tool) in one phase, with antagonist review.
- **Alternative:** B, read both layouts for a period.
- **Answer (human, 2026-12-09):** the recommendation (A).
- **Consequence:** ADR 0028 (PROPOSED); a breaking change for existing projects, paid once by `docs migrate`.

### Q66 — Which kinds of document does the structure have?

- **Recommended:** A: a fixed set created by `init`: tickets, findings, adr, rfcs, prds, brainstorms, discussions, issues, workflow, agents, each with a 3-line README (what it is, who writes it, format); fixed in the product, the guard refuses a folder outside it, a new kind enters by ADR, not by config; `docs.adr` stays configurable.
- **Alternative:** B, the set in `config.yaml`.
- **Answer (human, 2026-12-09):** the recommendation (A).
- **Consequence:** a legitimate new folder is refused until an ADR adds it (ADR 0028, trade-offs).

### Q65 — Where does `findings/` go?

- **Recommended:** A: `docs/findings/{internal,external,archived}/`, same subdivision, moved by `docs migrate`; the paths cited in `FINDINGS.md`, ADRs and prompts are rewritten by the tool.
- **Alternative:** B, `findings/` stays at the repository root.
- **Answer (human, 2026-12-09):** the recommendation (A).
- **Consequence:** ADR 0028; many cited paths change, hence the rewrite by the tool.

### Q64 — Who produces and keeps the structure?

- **Recommended:** A: the tool: `maestro docs init` (creates the tree and a short README per kind; called by `maestro setup`), `maestro docs migrate` (moves an existing tree with `git mv`; `--dry-run` writes nothing; refuses a dirty tree; rewrites links and the paths cited in records), a guard that refuses creating a folder outside the layout at the docs root, and a `ticket check` step that warns about a structure outside the layout. Never moved by hand (Q56).
- **Alternative:** B, a convention in text only.
- **Answer (human, 2026-12-09):** the recommendation (A).
- **Consequence:** ADR 0028; four pieces to build in Phase 8.

### Q63 — Where do tickets live?

- **Recommended:** A: `<docs.root>/tickets/<ticket>/`; one folder per kind of document at the root of `docs/`, nothing loose. This changes the contract read by `guard-delegation-plan`, `stop-logbook`, `guard-pr-draft`, `ticket check|init|status` and `task`.
- **Alternative:** B, keep `<docs.root>/<ticket>/`.
- **Answer (human, 2026-12-09):** the recommendation (A).
- **Consequence:** ADR 0028 amends the ticket path of ADR 0027.

### Q62 — What does `maestro ticket init` do?

- **Recommended:** A: it only automates copying the template (without the ADR example) and recording the mode, creates an empty `PROGRESS.yaml` and a `NEXT-SESSION.md` with an empty delimited prompt block; runs in the worktree made by `task open`; refuses an existing `docs/<ticket>/`, a bad id or a bad mode.
- **Alternative:** B, one command that also calls `task open`.
- **Answer (human, 2026-12-09):** "A".
- **Consequence:** the skill `ticket-init` calls `task open` and then `ticket init`; the `.env` check and the grilling stay with the agent.

### Q61 — What does `maestro ticket check` verify?

- **Recommended:** A: structure (FAIL), coherence with git (WARN), drift against `LOGBOOK.md` by a mention of the phase in a dated entry (WARN, the LOGBOOK wins); exit 0 with no FAIL, 1 with a FAIL.
- **Alternative:** B, structure and format only.
- **Answer (human, 2026-12-09):** "A".
- **Consequence:** the drift rule of FIND-INT (PROGRESS.yaml is a cache) is met by the narrowest mechanical rule; a false WARN is possible, hence not a FAIL.

### Q60 — Who writes `PROGRESS.yaml`?

- **Recommended:** A: only the tool, by `maestro ticket progress set --phase --category --status`; the format is checked by `ticket check`; the agent never edits the YAML.
- **Alternative:** B, the agent edits by hand.
- **Answer (human, 2026-12-09):** "A".
- **Consequence:** `ticket init` creates the file; `ticket-verify` tells the agent to run the command when closing a phase.

### Q59 — Where does `ticket status` take the Wayfinder block and the next-session prompt from?

- **Recommended:** A: facts the tool can check (ticket and mode from `INDEX.md`, branch, worktree and clean tree from git, phase states from `PROGRESS.yaml`); the prompt copied from a delimited block of `NEXT-SESSION.md`; a missing datum prints `unknown` and names the file.
- **Alternative:** B, free-text `done`/`now`/`next` fields in `PROGRESS.yaml`.
- **Answer (human, 2026-12-09):** "A".
- **Consequence:** closes FIND-INT-018 once delivered; Q20 and Q21 stand.

### Q58 — How does `task close` handle a squash-merged branch?

- **Context:** `gh` reports a squash-merged pull request as `MERGED`, but the branch is not an ancestor of the default branch, so the F4 preflight refuses it ("nothing was removed") and the worktree and branch are removed by hand. `git branch -d` would refuse it, and `-D` is never used (ADR 0025).
- **Options:** keep the refusal (current behaviour); or allow `-D` only after `gh` says `MERGED` and the pull request head equals the branch tip (a decision for the human, since it relaxes the "never forced" rule).
- **Recommended:** keep the refusal until the human says that squash is the normal merge here.
- **Answer (human, 2026-12-09):** "aprovo suas sugestões" (the recommendation: keep the refusal).
- **Consequence:** `task close` keeps refusing a squash-merged branch; `-D` is never used.

### Q57 — Does the human accept ADRs 0010–0024 at the Phase 6 gate?

- **Recommended:** accept all fifteen; the open points are findings, not ADR defects.
- **Answer (2026-12-09):** "aceito"

### Q56 — When is the wiki structure of `docs/` (FIND-INT-062) handled?

- **Recommended:** register it as a finding and handle it in the next phase as its own ticket, after a design discussion and an ADR.
- **Answer (2026-12-09):** "Exato, proxima fase, não vamos criar problemas, mas lembre isso que eu to falando eu não quero que vc simplesmente pare e manualmente mova coisas, isso tudo é determinisco e garantido pela ferramenta estamos construindo e guards."

### Q55 — What is done with FIND-INT-058..061 and the live test before the merge?

- **Recommended:** fix FIND-INT-058 only (about 100k tokens), then the live test and the merge; 059–061 stay documented.
- **Answer (2026-12-09):** "1"

### Q54 — How are the 2 WARN of round 2 of review 076 handled?

- **Recommended:** fix both (space before `—`, BOM), list the other gaps in the matrix, no round 3.
- **Answer (2026-12-09):** "Corrigir os 2 + documentar o resto (Recomendado)"

### Q53 — Which points of round 1 of review 074 are fixed before round 2?

- **Recommended:** fix two defects (`guard-delegation-plan` counting "approved-not" and "approved? no" as approved; a FIFO `AUDIT.md` hanging it) and list the remaining bypasses in the enforcement matrix as still getting through.
- **Answer (2026-12-09):** "Corrigir 2 defeitos + documentar o resto (Recomendado)".

### Q52 — When should a hook refuse a delegation without an approved plan (RF-28, FIND-INT-053)?

- **Recommended:** only with `workflow.enabled`, on a ticket branch, for the workflow's subagents, when `## Orchestration plan` in the ticket's `AUDIT.md` lacks a filled table row or a `**Decision:**` line starting with "approved". The model is not checked.
- **Answer (2026-12-09):** "ok".

### Q51 — Should a push from a repository outside the project keep asking for confirmation (`guard-push`)?

- **Recommended:** yes, keep it as built, with this project's mode.
- **Answer (2026-12-09):** "ok", read as accepting the recommendation.

### Q50 — What decides that a push is in `local` mode and needs confirmation (FIND-INT-052)?

- **Recommended:** on a ticket branch, the `mode` of its `INDEX.md`; elsewhere, or when it cannot be read, `workflow.mode`, defaulting to `local`; only with `workflow.enabled`. The current branch is judged, not the one named in the command.
- **Answer (2026-12-09):** "ok".

### Q49 — Should the real confirmation prompt be built on what delegation 067 established?

- **Recommended:** yes; prompt in `default`, `acceptEdits`, `auto` and `dontAsk`; refuse in `bypassPermissions`, `plan` and a missing or unknown mode; document that software set up to answer prompts can approve; the human sees one prompt on screen before the gate, else back to refusing.
- **Answer (2026-12-09):** "yes, accepted".

### Q48 — Should FIND-INT-051 be closed as already fixed, and plan step 6 dropped?

- **Recommended:** yes; step 3 of `ticket-init` has checked that the kit is committed on the default branch since 2.1.57.
- **Answer (2026-12-09):** "yes".

### Q47 — Should `guard-secrets` stop again the dumps that delegation 065 lets through, before 065 is committed?

- **Recommended:** yes, with a narrow fix by a new executor: the old, stricter check applies only where the code can start a process.
- **Answer (2026-12-08):** "yes".

### Q46 — Should the existing `ask` decisions become real prompts (FIND-INT-057)?

- **Recommended:** yes; `ask` prompts and `deny` still refuses. Where a prompt cannot be relied on in the automatic permission modes, keep the refusal.
- **Answer (2026-12-08):** "yes".

### Q45 — Restart the FIND-INT-055 and 056 task with a new executor?

- **Recommended:** yes, all file changes with the file edit tool from the start; hooks stay on; any other block stops it.
- **Answer (2026-12-08):** "yes".

### Q44 — How is a push handled in `local` mode (FIND-INT-052)?

- **Recommended:** a real confirmation prompt for each push; if it cannot be relied on in the automatic permission modes, ask again.
- **Answer (2026-12-08):** "The recommendation is exactly what I have in mind, agent acts but human stays in control."

### Q43 — Fix FIND-INT-055 and 056 in Phase 6?

- **Recommended:** yes, both, as one small task after `guard-fresh-session`.
- **Answer (2026-12-08):** "yes both".

### Q42 — What does `guard-fresh-session` do with a message to a recipient it has no record of?

- **Recommended:** allow it, and state in the enforcement matrix that a lost or unwritten record lets a reuse pass.
- **Answer (2026-12-08):** "allow it".

### Q41 — How is the `guard-destructive` fix applied after `guard-secrets` refused it?

- **Recommended:** a new clean executor edits the two files with the file edit tool; hooks stay on.
- **Answer (2026-12-08):** "Yes".

### Q40 — Did you make or authorise the edits adding FIND-INT-051 to 054 to Phase 6?

- **Recommended:** if so, commit them separately, write the missing finding files and follow the widened plan.
- **Answer (2026-12-08):** "yes".

### Q39 — Fix `guard-destructive` on later lines (FIND-INT-050) in Phase 6?

- **Recommended:** yes, as a small task after `guard-pr-draft`.
- **Answer (2026-12-08):** "yes".

### Q38 — In `mode: local`, where is the delivery checklist and when is it filled?

- **Recommended:** a `## Delivery checklist` section in the ticket's `LOGBOOK.md`, one `- [x] <criterion> — <evidence>` line per criterion; filled with at least one item and every item ticked with evidence; the last such section counts. Status `VERIFYING` or `DONE` is required in both modes.
- **Answer (2026-12-08):** "as recommendation".

### Q37 — What in `AUDIT.md` lets `gh pr ready` through (spec §10, L13)?

- **Recommended:** `VERDICT: APPROVED` in the last verification round; or, only when the antagonist is optional, a `skip verification` or `override verification` row, with a reason, under "Skips and overrides". The template and the spec state the format.
- **Answer (2026-12-08):** "yes".

### Q36 — Fix the two reproduced batch gaps (FIND-INT-047, 048) in Phase 6?

- **Recommended:** yes, both, in one small task after delegation 058; FIND-INT-049 (macOS, not verified) stays filed for later.
- **Answer (2026-12-08):** "yes".

### Q35 — Allow file edits while a ticket branch is being rebased (FIND-INT-046)?

- **Recommended:** yes, only in the ticket's linked worktree while its ticket branch is the one being rebased; any other detached HEAD stays blocked.
- **Answer (2026-12-08):** "yes".

### Q34 — Fix the `commands[]` cut (FIND-INT-043) in Phase 6?

- **Recommended:** yes, as a small separate task after step 2 and before the next hooks. Phase 6 requires hooks to read `commands[]`.
- **Answer (2026-12-08):** "yes".

### Q33 — Where does the logic of the new hooks live?

- **Recommended:** each hook is a small shell script that calls `maestro`, with the logic in TypeScript and the same config reader as `setup` and `doctor`. Cost: when `maestro` is found neither at its recorded path nor on `PATH`, the guard lets the action through with a warning, and the enforcement matrix says so.
- **Alternative:** everything in shell, with fragile parsing of YAML and front matter.
- **Answer (human, 2026-12-08):** "Suggestions approved."
- **Consequence:** the recommendation applies to steps 2, 3 and 5; step 6 records it in an ADR.

### Q32 — What do the hooks do when a ticket is active but its status cannot be read?

- **Recommended:** `guard-approval-gate` and `guard-pr-draft` block and name the file and the problem; edits under `docs/` and `how-to/` stay allowed. With the workflow off, no ticket folder or an unreadable config, the hooks do nothing.
- **Alternative:** allow with a warning, so a misspelled `status` silently switches off the approval gate.
- **Answer (human, 2026-12-08):** "ok".
- **Consequence:** read as the recommendation, which applies in steps 2 and 3.

### Q31 — Does `guard-ticket-branch` block when there is no ticket folder?

- **Gap:** FASE 6 says every hook is a no-op without a `docs/<ticket>/` for the current branch, and also that this hook blocks on the default branch and outside a ticket worktree, where that folder normally does not exist.
- **Recommended:** this hook is the exception: `workflow.enabled: true` alone activates it. It blocks only file edits inside the repository and `git commit`. The other hooks still need the ticket folder.
- **Alternative:** follow the no-op rule strictly, which leaves the default branch unprotected.
- **Answer (human, 2026-12-08):** "Yes, I accept recomendation".
- **Consequence:** the recommendation applies, in step 2.

### Q30 — Are the migrations of older installs removed (FIND-INT-031)?

- **Recommended:** yes, as the first step of Phase 6. It extends Q24. Cost: a project set up by an old version can end up with duplicate hooks that `doctor` no longer reports.
- **Alternative:** keep them.
- **Answer (human, 2026-12-08):** "yes."
- **Consequence:** FIND-INT-031 is in Phase 6 scope. The answer is not an approval of the plan.

### Q29 — How is Phase 5 closed after review round 2?

- **Recommended (A):** one more fix delegation for the crashes, the combined `Agent` items, the broken `config.yaml` symlink and the document points; accept parallel `setup` and the three odd values; no third review.
- **Alternatives:** (B) the same with a third review; (C) accept everything and go to the gate.
- **Answer (human, 2026-12-08):** "a".
- **Consequence:** delegation 051 (executor, sonnet) fixes; the link check becomes 052. The accepted points are FIND-INT-037 and 038. The skipped review is recorded in `FINDINGS.md`.

### Q28 — Which points of review round 1 are fixed and which accepted?

- **Recommended:** fix 1 to 8 (unchecked `agents.antagonist` tools; crashes on malformed config; `.env` copied into an agent file; unsafe `branch_prefix` and docs paths; very long names; default names in the other role; disabled optional antagonist; ADR and text accuracy). Accept: unknown keys are silent; MCP write tools and an executor `*`; a hand-edited antagonist file is kept; existing projects keep old texts (FIND-INT-035); this repository's config has no `workflow` or `agents` block until `setup` runs.
- **Alternative:** fix only the two `FAIL`s.
- **Answer (human, 2026-12-08):** "I accept, 1."
- **Consequence:** read as the recommended option, listed first: 1 to 8 are fixed in delegation 048, the five points are accepted (rule 14c), then review round 2.

### Q27 — What is the default of `workflow.enabled`?

- **Gap:** FASE 5 item 1 declares the key as a boolean and gives no default. The Phase 6 hook `guard-ticket-branch` blocks edits and commits on the default branch, and outside a ticket worktree, when it is true.
- **Recommended:** `false`. A project turns the workflow on; `setup` alone never starts blocking work in an existing repository.
- **Alternative:** `true`. The workflow is enforced from the first `setup`, and a project turns it off.
- **Answer (human, 2026-12-07):** "q27. a)".
- **Consequence:** `workflow.enabled` defaults to `false`.

### Q26 — With `maestro.subagents` filled, which agent is the executor and which is the antagonist?

- **Gap:** the workflow delegates to `executor` and `antagonist` by name (maestro tools, skills, the mandatory antagonist). A full override may list other names.
- **Recommended:** each entry declares `role: executor | antagonist`. `setup` refuses a list with no executor, or with no antagonist while it is mandatory, and builds the maestro's `Agent(...)` tool from the listed names.
- **Alternative:** the list must use the names `executor` and `antagonist` for those two, and any other entry is an extra.
- **Answer (human, 2026-12-07):** "Q26. I agree with recomendation. Yes I want, is that sufice, can we have progress?"
- **Consequence:** each `maestro.subagents` entry declares a role; `setup` validates the list and builds the maestro's `Agent(...)` tool from it; the role decides what the agent may use (an antagonist gets no editing tool).


### Q25 — Does the whole `maestro:` config block go?

- **Evidence:** the projection reads only `maestro.instruction` from the block (`src/agents/project.ts`); `maestro.subagents` is validated and never projected.
- **Recommended:** delete the whole block.
- **Alternative:** keep only `maestro.instruction`.
- **Answer (human, 2026-12-07):** "Why is maestro.subagents old config? this is basically how I want it to be,  .maestro/subagents/<name>/behavior.md here is basically the defaults, however I can simply use the maestro.subagents to override it provided a project level subagent, if empty no overrides, the only think to decide it, if subagents is filled, do we combine default executor and antagonist with the custom (with other name) or completely overrides the subagents, using now only what is in subagents under maestro? I believe completely is better and more consistent to handle."
- **Consequence:** the recommendation is rejected. `maestro.subagents` stays and becomes the project override: empty means the defaults; filled replaces the default subagents entirely. Entries keep their own model, tools and instructions, so the Q24 removal of `cognition.model` and `capability.tools` applies only to the maestro's own profile. Projecting these entries is new work.

### Q24 — Which old config fields does Phase 5 treat as removed?

- **Gap:** FASE 5 item 2 says to remove the fields that served only external backends or Ollama, and to ignore them with a warning in old configs. `maestro.execution.runtime` (`auto|native|cli`) and `maestro.execution.concurrency` are still in the schema and backfilled by `setup`; `task_types`, `maestro.cognition.model` and `maestro.capability.tools` are ignored with no warning.
- **Recommended:** treat all five as removed: out of the schema and defaults, left untouched in an existing file, named by a `doctor` WARN, never a failure. `context_budget` and `reasoning_effort` stay, because they are not tied to a backend; that no code in `src/` reads them is filed as a finding.
- **Alternative:** only `execution.runtime` and `task_types`.
- **Answer (human, 2026-12-07):** "047 - old-config compatibility? I don't want ANY old compatibility, it is bye bye farwell."
- **Consequence:** neither option applies as written. Removed fields are deleted with no legacy reading and no warning. This supersedes the compatible reading and the warning of FASE 5 item 2, and the old-config tests in its "done when". It is not an approval of the plan.


### Q23 — Worktree cleanup and commits in the delivered kit

- **Question:** review 035 found that the kit removes a worktree "directly" without checks and never says who commits or pushes. The spec is silent on commits.
- **Applied by maestro:** cleanup after merge runs directly only when the merge is confirmed, the tree is clean, nothing is unpushed and no file exists only there; otherwise it asks. The Maestro commits on the ticket branch at each closed step; push and draft PR only in `full` mode; never on `main`.
- **Added by 038:** the Maestro also pushes after evidence and after each review round without asking again; records written after the merge go to `chore/<ticket-id>-records` with their own PR, an exception to one PR per ticket (RF-01).
- **Answer (human, 2026-12-07):** all of it confirmed, as recommended. The records-branch exception is added to spec RF-01.

### Q22 — Who creates the ticket worktree

- **Conflict:** spec §5.7 gave the worktree and the `_template/` copy to the Executor; the delivered `ticket-init` gives them to the Maestro.
- **Answer (human, 2026-12-07):** the Maestro, as recommended. The spec row is amended; the skill is unchanged.

### Q21 — Does `PROGRESS.yaml` stay in Phase 4?

- **Conflict:** it is listed as a Phase 4 follow-up, but its main reader, `ticket status`, is built in Phase 7.
- **Recommended:** move it to Phase 7, with the command and the entry format it is checked against.
- **Alternative:** keep it in Phase 4.
- **Answer (human, 2026-12-07):** "a".
- **Consequence:** `PROGRESS.yaml` is a Phase 7 item. `OVERVIEW.md` and `FINDINGS.md` are updated with the first Phase 4 commit.

### Q20 — How far does FIND-INT-018 go in Phase 4?

- **Conflict:** the finding asks the tool itself to surface the Wayfinder block and the next-session prompt; `maestro ticket status` is a Phase 7 item.
- **Recommended:** in Phase 4 the rules block and the workflow skills require both, in a fixed format; Phase 7 `ticket status` prints them.
- **Alternative:** build a status command in Phase 4.
- **Answer (human, 2026-12-07):** "a".
- **Consequence:** instructions only in Phase 4. FIND-INT-018 stays open until Phase 7.

### Q19 — Do the config entries of the three agents move into Phase 4?

- **Conflict:** Phase 4.4 projects the agents from `.maestro/config.yaml`, which has only a `maestro` block and `subagents: []`; Q5 left the config part of the registration to Phase 5.
- **Recommended:** move only the agent registration into Phase 4: `description`, `model`, `tools` and `enabled` for each, models `inherit`, `sonnet`, `sonnet`. Phase 5 keeps the `workflow` block.
- **Alternative:** move 4.4 to Phase 5.
- **Answer (human, 2026-12-07):** "a".
- **Consequence:** the agent registration is a Phase 4 item. The `workflow` block, including the optional-antagonist key, stays in Phase 5. `OVERVIEW.md` phase lines are updated with the first Phase 4 commit.

### Q18 — Does the bootstrap `.claude/agents/maestro.md` stay tracked?

- **Conflict:** the task prompt keeps it untracked until Phase 4.4 unless the human approves a commit for it; `1abd343` committed it and no approval is recorded (FIND-INT-023).
- **Recommended:** keep it tracked and unchanged. In Phase 4.4 the official projection goes to quarantine, `doctor` warns and the human decides the swap.
- **Alternative:** stop tracking it; new worktrees would not have the agent until `setup` runs.
- **Answer (human, 2026-12-07):** "a".
- **Consequence:** the file stays tracked and unchanged. FIND-INT-023 is settled; its row and file are updated with the first Phase 4 commit.

### Q17 — After an optional antagonist ran and did not approve, can it still be skipped?

- **Gap:** `docs/workflow/spec.md` §5.4 says human approval alone closes the gate when an optional antagonist is skipped. It does not say what happens once it has run and returned `CHANGES_REQUIRED` or `ESCALATE_TO_HUMAN`. Found by the antagonist (delegation 026).
- **Recommended:** no. Once it runs, its verdict counts: the gate needs `APPROVED`, or goes through the existing escalation to the human. Justification: otherwise a negative verdict can be relabelled as a skip.
- **Alternative:** yes; the human may close the gate at any time, and `AUDIT.md` records that the verdict was overridden, with the reason.
- **Answer (human, 2026-12-07):** "B".
- **Consequence:** with an optional antagonist, the human may close the gate at any time, whatever verdict it returned; `AUDIT.md` records that the verdict was overridden, with the reason. A mandatory antagonist is not affected.

### Q16 — When an optional antagonist is not mandatory, what makes it run?

- **Conflict:** `docs/workflow/spec.md` §5.4 and ADR 0019 say it runs "on risk, ambiguity or the human's request". No source or answer states this for the kit's workflow: maestro copied it from this repository's working agreement (`METHODOLOGY.md` rule 8) into brief 022. Found by the antagonist (delegation 024).
- **Recommended:** keep the rule and record it as your decision. Justification: without a trigger, "optional" leaves the Maestro with no criterion for running it, and `AUDIT.md` already records the reason of each skip.
- **Alternative:** remove the sentence; the spec then says only that it is optional, and when to run it is left to the project's configuration (Phase 5).
- **Answer (human, 2026-12-07):** "A".
- **Consequence:** an optional antagonist runs on risk, ambiguity or the human's request. `docs/workflow/spec.md` §5.4 already says so; ADR 0019 records it as part of the decision.

### Q15 — Is the comment in `src/extensions/router.ts` fixed in this phase?

- **Conflict:** the approved plan includes it; any change under `src/` fails the version checksum gate without a bump in `package.json`, and a new version on `main` produces a release.
- **Recommended:** leave it to Phase 4, which changes shipped files anyway.
- **Answer (human, 2026-12-07):** "A".
- **Consequence:** `src/` is not changed in Phase 3. FIND-INT-009 stays open for this one item.

### Q14 — With the antagonist optional and skipped, what closes the gates that require `APPROVED`?

- **Gap:** Q7 lets a project make the antagonist optional. RF-11, the ADR state diagram (§5.3), the `ticket-analyze` exit (§5.7), the Phase 2 gate (§6), the loop (§7.3) and `visuals/02-pipeline.svg` still require its `APPROVED` (9×`PASS`). A skip has no stated place of record.
- **Recommended:** when it is skipped, the human approval alone closes the gate, and the skip is recorded in `AUDIT.md` with its reason.
- **Answer (human, 2026-12-07):** "A".
- **Consequence:** spec §5.4 states the rule and RF-11, §5.2, §5.3, §5.7, §6, §7.3 and `visuals/02-pipeline.svg` point to it. ADR 0019 records it. The Phase 7 AUDIT verification accepts a recorded skip.

### Q13 — What replaces the link to the gap analysis in spec §8?

- **Conflict:** spec §8 links `maestro-gap-analysis.md`, which the task prompt says not to copy; it also describes code removed since.
- **Recommended:** §8 keeps its number and points to `enforcement-matrix.md` instead.
- **Answer (human, 2026-12-07):** "A".
- **Consequence:** spec §8 points to `enforcement-matrix.md`.

### Q12 — Is `docs/workflow/enforcement-matrix.md` part of Phase 3?

- **Conflict:** the task prompt puts it in Phase 3; the phase line in `OVERVIEW.md` and the human's scope line do not name it.
- **Recommended:** include it, with separate columns for what is enforced today (checked against the code) and what is planned, with its phase. Phases 6 and 9 update it.
- **Answer (human, 2026-12-07):** "A".
- **Consequence:** the matrix is part of Phase 3, with "enforced today" and "planned" kept apart.

### Q11 — How many branches and PRs does a ticket have in the spec?

- **Conflict:** RF-01 gives a ticket one worktree and branch, `feat/<ticket-id>`. Rule 9 and ADR 0018 give each phase of this ticket its own worktree and PR.
- **Recommended:** the spec keeps one branch and PR per ticket by default, with prefix `feat/`; `config.yaml` can change the prefix and allow a ticket to be split into several sequential PRs. Rule 9 stays as this repository's practice. Accepting this also chooses the prefix that FIND-INT-007 leaves open.
- **Answer (human, 2026-12-07):** "A".
- **Consequence:** the spec keeps one branch and PR per ticket, prefix `feat/`, with both changeable in `config.yaml` (Phase 5). FIND-INT-007: the prefix is chosen.

### Q10 — Which format and status values does an ADR use?

- **Conflict:** spec §5.3 requires six fields, including real contracts and payloads, with `PROPOSED | ACCEPTED | REJECTED | SUPERSEDED`. The `domain-modeling` skill's `ADR-FORMAT.md`, which the task prompt names for D10–D17, asks for one paragraph, with optional `proposed | accepted | deprecated | superseded`.
- **Recommended:** the spec's six fields and the wiki's upper-case status values; "Contracts and payloads" may say `Not applicable`, with the reason. The installed skill is not edited.
- **Answer (human, 2026-12-07):** "A".
- **Consequence:** D10–D17 and ADR 0019 are written with the six fields. The spec, and in Phase 4 the kit skills, state that this format prevails over the installed `domain-modeling` skill.

### Q9 — Where do ADRs live in the workflow the spec describes?

- **Conflict:** spec §5.2 puts ADRs in `docs/<ticket>/adr/`. This repository decided one sequential series in `docs/adr/` (FIND-INT-009), and `docs/agents/domain.md` and the `domain-modeling` skill read `docs/adr/`.
- **Recommended:** the spec follows `docs/adr/` by default, the ticket's `adr/000-index.md` links to the ADRs of that ticket, and `config.yaml` can change the location. In this repository 0010–0018 are moved, not copied.
- **Answer (human, 2026-12-07):** "A".
- **Consequence:** the spec places ADRs in `docs/adr/` by default; a ticket's `adr/000-index.md` links to its ADRs. The location key in `config.yaml` is a Phase 5 item, and the Phase 7 ADR verification follows it. ADRs 0010–0018 are moved in this phase.

### Q8 — In which language does the spec enter the repository?

- **Conflict:** the spec `README.md` and the labels of its four SVGs are in Portuguese; `.maestro/config.yaml` has `language.default: en_US` with no exceptions.
- **Recommended:** translate both the text and the SVG labels into English. The Portuguese original stays outside the repository, unchanged.
- **Answer (human, 2026-12-07):** "A. E n, n precisa preservar nada em ptbr, a config do project é english então english, o portuguese foi uma limitação de uma tool (specsfy) que já foi removido."
- **Consequence:** the spec text and SVG labels are translated into English, and no Portuguese version is kept in the repository. This includes names the spec fixes, such as the `## Plano de orquestração` heading. The external original is outside the repository and is not touched. Portuguese text elsewhere in the repository is filed as FIND-INT-019.

### Q7 — Is the antagonist mandatory in the workflow that `docs/workflow/spec.md` describes?

- **Conflict:** the source spec requires the antagonist (RF-10, RF-11, §5.3 "9×PASS + human", `visuals/01` and `02`). `METHODOLOGY.md` rules 7–8 and ADR 0018 make it optional.
- **Recommended:** keep it mandatory in the spec (the product the kit delivers), and state there that ADR 0018 covers only how this repository builds the kit. Justification: the context of ADR 0018 limits its reasoning to the current deliverables (removals and documentation checked by the test suite). Cost: this ticket's own wiki would not satisfy the planned `ticket check` verification 6 where the antagonist was skipped.
- **Answer (human, 2026-12-07):** "A. but since all config and decisions are config.yml -able, the user must be able to change it in the config and make it optional, but the default yes mandatory."
- **Consequence:** the spec makes the antagonist mandatory by default and states that `config.yaml` can make it optional. The key does not exist yet; it belongs to the Phase 5 `workflow` block, and the Phase 7 `ticket check` verification 6 must honour it. To be recorded as an ADR (`0019`).

### Q6 — Destiny of `plan`/`run`/`report`, cli telemetry and the SPEC-0018 briefing

- **Evidence (executor 001, checked by maestro):** `plan`, `run`, `report` are dispatched (`src/cli.ts:537-539`); telemetry is recorded only in the cli path (`src/delegation/run.ts`); `.maestro/plans/` and `.maestro/telemetry/` do not exist in the repo. The SPEC-0018 briefing (`src/delegation/brief.ts`, `behavior.ts`, `run.ts:88-135`) is a partial base for the 3 agents.
- **Configured default (`.maestro/config.yaml`):** no key defines this. If nothing changes, the code stays untouched until Phase 1.
- **Recommended:** remove from scope (`plan`/`run`/`report`, cli runtime, non-Claude backends, multi-agent telemetry); keep and extend the native SPEC-0018 briefing as the base of the 3 agents. Justification: D10 (Claude-only) and lowest maintenance cost; nothing in the repo uses these paths.
- **Answer (human, 2026-12-06):** "Remover do escopo (Recomendado)".
- **Consequence:** Phase 1 category I includes these modules and the `task_types` block; they are removed in Phase 1/2 by approved commits, not now. The SPEC-0018 briefing is extended in Phase 4 (return channel, verdict parsing, independence of the antagonist, `tools`/`model` validation). The Phase 1 inventory must list each removed module with its evidence before any deletion, per the batch-deletion rule.
- **Correction (human, 2026-12-07, FIND-INT-012):** category F (`551626d`) removed the SPEC-0018 briefing code together with `src/delegation/`. The human accepted the removal. The statement above that this briefing is extended in Phase 4 no longer applies; Phase 4 does not start from that code (recoverable with `git show 551626d^:src/delegation/brief.ts`).

### Q5 — Default models of the agents

- **Recommended:** `maestro: inherit`, `executor: sonnet`, `antagonist: sonnet`, per D17.
- **Answer (human, 2026-12-06):** option 1 (recommended), with these rules:
  1. Values come **only** from `.maestro/config.yaml`. Nothing is implied: every default is explicit in the config.
  2. `executor` and `antagonist` must be registered in the config (they are not yet).
  3. Maestro plans before any delegation and always states: its recommendation, with the justification (every recommendation needs one); the **configured default** that is used if the human changes nothing; and the model chosen.
  4. The focus is efficiency with the lowest cost.
  5. The human can set any default manually; maestro still plans first.
- **Verified in code (2026-12-06, `.maestro/config.yaml`):** `maestro.subagents: []` (no executor, no antagonist); `maestro.cognition.model: ""` (empty, so `inherit` is not yet written); the `task_types` block still uses the old context-window schema (orchestration from the previous system, a candidate for category I removal). **Consequence:** the registration of the 3 agents is part of Phase 5 (config) and 4.4 (projection), not already done.

### Q4 — Ticket identifier

- **Recommended:** `CLAUDE-KIT-001`.
- **Answer (human, 2026-12-06):** option 1 (recommended).
- **Consequence:** the wiki stays at `docs/CLAUDE-KIT-001/`; the branch and logs keep this name.

### Q3 — What happens to the untracked `MULTI_AGENT_ORCHESTRATION_PLAYBOOK.md`?

- **Recommended:** stays outside the repository; not committed, not moved; cited only as history in `REFERENCES.md`.
- **Answer (human, 2026-12-06):** option 1 (recommended).
- **Consequence:** no action in the repository. The file stays in the `main` checkout, untouched.

### Q2 — When is the PR opened?

- **Recommended:** draft after the Phase 0 gate, push at each phase gate, ready for review only at the end.
- **Answer (human, 2026-12-06):** option 1 (recommended). Also, the human's principles for commits: small and direct commits, following SOLID, DRY, YAGNI, KISS and similar principles, applied to the commits and to the code. A large PR is acceptable as long as each commit is well defined, documented, and has no overlap with the others.
- **Consequence:** PR opened as draft after the Phase 0 gate; each phase is a set of commits with a clear scope; the commit description states what changes and why; no overlap between commits.

### Q1 — Ticket mode (`full` or `local`)

- **Question:** which mode does this ticket use?
- **Recommended:** `local`.
- **Answer (human, 2026-12-06):** `full`. Maestro delivers everything. The human does not open PRs or push; maestro opens the PR and notifies the human when it is ready for review on GitHub, where the human does the review. The human's answer overrides the Phase 9 wording "PR and push stay with the human"; this is recorded as an explicit approval for opening the PR and pushing. Gates between phases still apply.
- **Consequence:** `INDEX.md` → `mode: full`. The `full` flow applies (PR as draft, CI, review). Branch prefix matters now: see FIND-INT-007.
