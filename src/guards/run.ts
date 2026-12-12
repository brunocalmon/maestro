/**
 * The rules behind the `guard-ticket-branch`, `guard-approval-gate`,
 * `guard-pr-draft`, `guard-push`, `guard-delegation-plan`, `guard-docs-layout` and `stop-logbook`
 * hooks, and the entry to those of `guard-fresh-session` (`fresh-session.ts`).
 * Each hook script hands the event it received to `maestro guard <name>`.
 */
import { existsSync } from "node:fs";
import { isAbsolute, join, relative } from "node:path";
import type { WorkflowSection } from "../config/schema.js";
import { readWorkflow, workflowSubagents } from "../config/workflow.js";
import { acceptedNames, KINDS_TEXT, oldLayoutHint, ROOT_FILE, ticketPath } from "../docs/layout.js";
import { logEntries, notFiles, RECORDS_FORMS } from "../ticket/records.js";
import { freshSession, type SessionEvent } from "./fresh-session.js";
import { findCommits, findCreations, findPullRequestCalls, findPushes, type CommitCall, type PullRequestCall } from "./shell-commits.js";
import {
  belongsToProject, committedAfter, committedOwn, deliveryChecklist, follow, isDirectory, isFilled, isInside, isNewerThan,
  lastVerification, nearestDirectory, orchestrationPlan, readRecord, realLocations, rebasedBranch, recordsVerificationSkip,
  repositoryAt, ticketOf, ticketState, uncommittedChanges, type Repository, type TicketState,
} from "./ticket-state.js";

export const GUARDS = [
  "ticket-branch", "approval-gate", "pr-draft", "push", "stop-logbook", "fresh-session", "delegation-plan", "docs-layout",
] as const;
export type GuardName = (typeof GUARDS)[number];

const EDIT_TOOLS = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);
const SHELL_LANGUAGES = new Set(["shell", "bash", "sh", "zsh"]);
const APPROVED = ["APPROVED", "IMPLEMENTING", "VERIFYING", "DONE"];
const DELIVERABLE = ["VERIFYING", "DONE"];
const ITEM = /^- \[[xX]\] (.*?) — (.*)$/;

interface HookEvent {
  tool_name?: string;
  cwd?: string;
  tool_input?: Record<string, unknown>;
  stop_hook_active?: boolean;
}

const text = (value: unknown): string | null => (typeof value === "string" && value !== "" ? value : null);

/** The command lines of a shell tool: `command`, else shell `code`, else each of `commands[]`. */
function commandLines(input: Record<string, unknown>): string[] {
  const command = text(input.command);
  if (command !== null) return [command];
  const code = text(input.code);
  if (code !== null && SHELL_LANGUAGES.has(text(input.language) ?? "shell")) return [code];
  if (!Array.isArray(input.commands)) return [];
  return input.commands.flatMap((item) => text(item) ?? text(item?.command) ?? []);
}

function branchDenial(repository: Repository, settings: WorkflowSection, action: string): string | null {
  const { root, branch, gitDir, commonDir, defaultBranches } = repository;
  const wanted = `${settings.ticket.branch_prefix}<ticket matching ${settings.ticket.pattern}>`;
  const found = branch === null ? "HEAD is detached"
    : defaultBranches.includes(branch) ? `branch ${branch} is the default branch`
    : ticketOf(branch, settings) === null ? `branch ${branch} is not a ticket branch`
    : gitDir === commonDir ? `branch ${branch} is checked out in the main checkout, not in a linked worktree`
    : null;
  if (found === null) return null;
  return [
    `guard-ticket-branch: ${action} refused.`,
    `Rule: with workflow.enabled, files are edited and commits are made only in a linked worktree on a branch ${wanted}.`,
    `Found: ${join(gitDir, "HEAD")}: ${found} (repository ${root}).`,
    `Do: work in the ticket's worktree, creating it if needed with git worktree add <path> -b ${settings.ticket.branch_prefix}<TICKET>.`,
  ].join("\n");
}

/**
 * A rebase detaches HEAD; to edit the conflicts, a linked worktree rebasing a
 * ticket branch is judged as being on it. Commits do not get this.
 */
function asRebasing(repository: Repository, settings: WorkflowSection): Repository {
  if (repository.branch !== null || repository.gitDir === repository.commonDir) return repository;
  const branch = rebasedBranch(repository);
  return ticketOf(branch, settings) === null ? repository : { ...repository, branch };
}

function approvalDenial(repository: Repository, settings: WorkflowSection, file: string): string | null {
  const open = [settings.docs.root, "how-to"];
  if (open.some((folder) => isInside(file, join(repository.root, folder)))) return null;
  const state = ticketState(repository, settings);
  if (state === null || APPROVED.includes(state.status ?? "")) return null;
  const found = state.status === null ? state.problem : `status is ${state.status}`;
  return [
    `guard-approval-gate: edit of ${file} refused.`,
    `Rule: until the ticket is approved, only ${settings.docs.root}/ and how-to/ are edited; status must be one of ${APPROVED.join(", ")}.`,
    `Found: ${state.index}: ${found}.`,
    `Do: finish the analysis in ${state.folder}/ and ask the person to approve it; the status is set to APPROVED only on their approval.`,
  ].join("\n");
}

interface Obstacle {
  rule: string;
  file: string;
  value: string;
  todo: string;
}

function fullObstacle(state: TicketState, settings: WorkflowSection): Obstacle | null {
  const file = join(state.folder, "AUDIT.md");
  const { mandatory } = settings.antagonist;
  const rule = "in mode full, the last \"## Round N — verification\" section of AUDIT.md ends in the line \"VERDICT: APPROVED\"" +
    (mandatory ? "" : ", or its \"Skips and overrides\" table has a \"skip verification\" or \"override verification\" row with its reason");
  const todo = "have the antagonist verify the delivery and record its round in AUDIT.md" +
    (mandatory ? "" : ", or, only on the person's decision, record the skip or override with its reason") + ".";
  const audit = readRecord(file);
  if (audit === null) return { rule, file, value: "the file is missing or cannot be read", todo };
  const round = lastVerification(audit);
  if (round?.end === "VERDICT: APPROVED" || (!mandatory && recordsVerificationSkip(audit))) return null;
  const value = round === null ? "there is no \"## Round N — verification\" section" : `"${round.heading}" ends in "${round.end}"`;
  return { rule, file, value, todo };
}

function localObstacle(state: TicketState): Obstacle | null {
  const file = join(state.folder, "LOGBOOK.md");
  const rule = "in mode local, the last \"## Delivery checklist\" section of LOGBOOK.md has at least one item and every item is \"- [x] <criterion> — <evidence>\", both filled";
  const todo = "append to LOGBOOK.md a \"## Delivery checklist\" section with each criterion checked and its evidence.";
  const logbook = readRecord(file);
  if (logbook === null) return { rule, file, value: "the file is missing or cannot be read", todo };
  const items = deliveryChecklist(logbook);
  if (items === null) return { rule, file, value: "there is no \"## Delivery checklist\" section", todo };
  if (items.length === 0) return { rule, file, value: "the last \"## Delivery checklist\" section has no item", todo };
  const open = items.find((item) => {
    const parts = ITEM.exec(item);
    return !parts || !isFilled(parts[1]!) || !isFilled(parts[2]!);
  });
  return open === undefined ? null : { rule, file, value: `the item "${open}"`, todo };
}

/** What keeps the ticket's pull request in draft, or `null` when it may leave it. */
function draftObstacle(state: TicketState, settings: WorkflowSection): Obstacle | null {
  const index = { file: state.index, todo: `finish the verification of ${state.ticket} (skill ticket-verify) and record it in INDEX.md.` };
  if (!DELIVERABLE.includes(state.status ?? "")) {
    const value = state.status === null ? state.problem! : `status is ${state.status}`;
    return { ...index, rule: `status must be ${DELIVERABLE.join(" or ")}`, value };
  }
  if (state.mode === "full") return fullObstacle(state, settings);
  if (state.mode === "local") return localObstacle(state);
  const value = state.mode === null ? "the front matter has no mode" : `mode is ${state.mode}`;
  return { ...index, rule: "mode must be full or local", value };
}

function pullRequestDenial(repository: Repository, settings: WorkflowSection, action: PullRequestCall["action"]): string | null {
  const state = ticketState(repository, settings);
  if (state === null) return null;
  if (action === "create") {
    return [
      "guard-pr-draft: gh pr create refused.",
      "Rule: with workflow.enabled, the pull request of a ticket is opened as a draft.",
      `Found: ${join(repository.gitDir, "HEAD")}: branch ${repository.branch} of ticket ${state.ticket}, and the command has no --draft.`,
      "Do: run gh pr create again with --draft.",
    ].join("\n");
  }
  const obstacle = draftObstacle(state, settings);
  if (obstacle === null) return null;
  return [
    "guard-pr-draft: gh pr ready refused.",
    `Rule: the pull request leaves draft only when the ticket may: ${obstacle.rule}.`,
    `Found: ${obstacle.file}: ${obstacle.value}.`,
    `Do: ${obstacle.todo}`,
  ].join("\n");
}

/**
 * Why a person has to confirm a push, or `null` in mode full. Any repository is
 * judged: the mode is its ticket's, else the project's `workflow.mode`.
 */
function pushQuestion(call: CommitCall | null, settings: WorkflowSection, projectDir: string): string | null {
  const repository = call !== null && isDirectory(call.dir) ? repositoryAt(call.dir, call.flags) : null;
  const state = repository === null ? null : ticketState(repository, settings);
  const declared = state?.mode === "full" || state?.mode === "local" ? state.mode : null;
  if ((declared ?? settings.mode) !== "local") return null;
  const source = declared !== null ? state!.index
    : `workflow.mode in ${join(projectDir, ".maestro", "config.yaml")} (local when not set)`;
  return [
    "guard-push: git push in mode local: a person has to confirm it.",
    "Rule: with workflow.enabled, nothing is pushed in mode local without a person's confirmation.",
    `Found: mode local, from ${source}.`,
    "Do: confirm only a push you want. Where no confirmation can be given, the push stays with the person to run.",
  ].join("\n");
}

function logbookDenial(repository: Repository, settings: WorkflowSection): string | null {
  const state = ticketState(repository, settings);
  if (state === null) return null;
  const logbook = follow(join(state.folder, "LOGBOOK.md"));
  const name = relative(repository.root, logbook);
  const changes = uncommittedChanges(repository);
  const others = changes.filter((change) => change.path !== name);
  const missing = !existsSync(logbook);
  let files = others.filter((change) => isNewerThan(repository, change, logbook)).map((change) => change.path);
  let found = missing ? `${logbook} is missing, with uncommitted changes` : `uncommitted changes newer than ${logbook}`;
  if (files.length === 0 && changes.length === others.length) {
    files = committedAfter(repository, logbook);
    found = `commits of ${repository.branch} changed files after the last one that touched ${logbook}`;
  }
  // A logbook that was deleted and not replaced is unrecorded by itself.
  if (files.length === 0 && !(missing && changes.length > 0)) {
    // Recorded: by this branch's work, so its last entry must say what it produced. An inherited logbook is not judged.
    const worked = changes.length > 0 || committedOwn(repository, logbook);
    return worked ? recordsDenial(repository, logbook) : null;
  }
  const shown = files.slice(0, 3).join(", ");
  const rest = files.length > 3 ? ` and ${files.length - 3} more` : "";
  return [
    `stop-logbook: end of turn refused, once.`,
    `Rule: with workflow.enabled, work on a ticket is recorded in its LOGBOOK.md before the turn ends.`,
    `Found: ${found}${shown ? `: ${shown}${rest}` : ""} (repository ${repository.root}).`,
    `Do: append what was done, with its results and ${RECORDS_FORMS}, to ${logbook}, then end the turn.`,
  ].join("\n");
}

/** Why the last entry of a logbook that records the work does not end the turn, or `null`. */
function recordsDenial(repository: Repository, logbook: string): string | null {
  const last = logEntries(readRecord(logbook) ?? "").at(-1);
  if (last === undefined) return null;
  const absent = notFiles(repository.root, last.paths).map((listed) => listed.path);
  if (last.recorded && absent.length === 0) return null;
  return [
    `stop-logbook: end of turn refused, once.`,
    `Rule: with workflow.enabled, each entry of a ticket's LOGBOOK.md says in a Records: line which documents it produced.`,
    `Found: ${logbook}:${last.line}: the last entry has no valid Records line${absent.length > 0 ? ` (not an existing file: ${absent.join(", ")})` : ""} (repository ${repository.root}).`,
    `Do: append to that entry a new Records line (the last one counts), ${RECORDS_FORMS}, then end the turn.`,
  ].join("\n");
}

/** The word `approved` alone, or followed by one of `,` `.` `;` `:`, by `—` (after optional spaces), or by a space and `by`, `on` or `per`. */
const APPROVAL = /^approved(?:$|[,.;:]|\s*—|\s+(?:by|on|per)(?![\p{L}\p{N}_]))/iu;
const APPROVAL_WORDING = "\"approved\", \"approved,\" (or . ; :), \"approved —\" (the dash may follow after spaces), \"approved by\", \"approved on\" or \"approved per\"";

/** What the ticket's `AUDIT.md` lacks to show an approved plan, or `null` when it shows one. */
function planObstacle(file: string): string | null {
  const audit = readRecord(file);
  if (audit === null) return "the file is missing or cannot be read";
  const plan = orchestrationPlan(audit);
  if (plan === null) return "there is no \"## Orchestration plan\" section";
  if (!plan.filled) return "the \"## Orchestration plan\" section has no filled row in its table";
  if (plan.decision === null) return "the \"## Orchestration plan\" section has no \"**Decision:**\" line";
  return APPROVAL.test(plan.decision) ? null : `the line "**Decision:** ${plan.decision}" is not "approved" alone or followed as ${APPROVAL_WORDING}`;
}

/** A ticket branch without its folder has no `AUDIT.md`, so it has no approved plan either. */
function delegationDenial(repository: Repository, settings: WorkflowSection, type: string): string | null {
  const ticket = ticketOf(repository.branch, settings);
  if (ticket === null) return null;
  const file = join(ticketPath(repository.root, settings.docs.root, ticket), "AUDIT.md");
  const found = planObstacle(file);
  if (found === null) return null;
  return [
    `guard-delegation-plan: delegation to ${type} refused.`,
    "Rule: with workflow.enabled, nothing is delegated on a ticket before AUDIT.md records an approved orchestration plan: " +
      "under \"## Orchestration plan\", a filled table row and a \"**Decision:**\" line that is \"approved\" alone or is followed by , . ; : — or by a space and by, on or per.",
    `Found: ${file}: ${found}${existsSync(join(repository.root, settings.docs.root, ticket, "INDEX.md")) ? `; ${oldLayoutHint(settings.docs.root, ticket)}` : ""}.`,
    `Do: present the orchestration plan to the person and record their decision in ${file}; write "approved" only when they approve it.`,
  ].join("\n");
}

/**
 * ADR 0028: something put directly under the docs root that is not one of the ten kinds (nor `docs.adr`) and is not `README.md`.
 * A folder or file that already exists is not judged (a project in the old layout keeps working on its own tree), and neither is anything inside a kind.
 */
function layoutDenial(repository: Repository, settings: WorkflowSection, path: string, action: string): string | null {
  const root = join(repository.root, settings.docs.root);
  if (!isInside(path, root) || path === root) return null;
  const first = relative(root, path).split("/")[0]!;
  const alone = relative(root, path) === first;
  if (acceptedNames(settings.docs).includes(first) || (alone && first === ROOT_FILE) || existsSync(join(root, first))) return null;
  return [
    `guard-docs-layout: ${action} refused.`,
    `Rule: the root of ${settings.docs.root}/ holds only the ten kinds (${KINDS_TEXT}) and ${ROOT_FILE}; a new kind enters by ADR 0028, not by creating a folder.`,
    `Found: ${path}: ${settings.docs.root}/${first}${alone ? "" : "/"} is not one of the ten kinds and does not exist yet.`,
    `Do: put the document inside the kind it belongs to (for example ${settings.docs.root}/rfcs/ or ${settings.docs.root}/discussions/), or record an ADR that adds the kind.`,
  ].join("\n");
}

function layoutGuard(event: HookEvent, input: Record<string, unknown>, cwd: string, settings: WorkflowSection, projectDir: string): string | null {
  const judge = (path: string, action: string): string | null => {
    for (const file of realLocations(path)) {
      const repository = repositoryAt(nearestDirectory(file));
      if (repository === null || !belongsToProject(repository, projectDir)) continue;
      const denial = layoutDenial(repository, settings, file, action);
      if (denial !== null) return denial;
    }
    return null;
  };
  if (EDIT_TOOLS.has(event.tool_name ?? "")) {
    const path = text(input.file_path) ?? text(input.notebook_path);
    return path === null ? null : judge(isAbsolute(path) ? path : `${cwd}/${path}`, `edit of ${path}`);
  }
  for (const line of commandLines(input)) {
    for (const path of findCreations(line, cwd, { CLAUDE_PROJECT_DIR: projectDir })) {
      const denial = judge(path, `creating ${path}`);
      if (denial !== null) return denial;
    }
  }
  return null;
}

/** The reason to refuse the event (for `push`, to ask about it), or `null` to allow it. */
export function runGuard(name: GuardName, rawEvent: string, projectDir: string): string | null {
  const { settings } = readWorkflow(projectDir);
  if (!settings.enabled) return null;
  const event = JSON.parse(rawEvent) as HookEvent;
  const input = event.tool_input ?? {};
  const cwd = text(input.cwd) ?? text(event.cwd) ?? process.cwd();

  if (name === "fresh-session") {
    // The project's repository, not the current directory's: it is the same for the whole session.
    const repository = repositoryAt(projectDir);
    return repository === null ? null : freshSession(event as SessionEvent, repository.commonDir);
  }

  if (name === "delegation-plan") {
    const type = text(input.subagent_type);
    if (event.tool_name !== "Agent" || type === null || !workflowSubagents(projectDir).includes(type)) return null;
    const session = text(event.cwd) ?? process.cwd();
    if (!isDirectory(session)) return null;
    const repository = repositoryAt(session);
    return repository === null || !belongsToProject(repository, projectDir) ? null : delegationDenial(repository, settings, type);
  }

  if (name === "stop-logbook") {
    if (event.stop_hook_active === true || !isDirectory(cwd)) return null;
    const repository = repositoryAt(cwd);
    return repository === null || !belongsToProject(repository, projectDir) ? null : logbookDenial(repository, settings);
  }

  if (name === "docs-layout") return layoutGuard(event, input, cwd, settings, projectDir);

  if (EDIT_TOOLS.has(event.tool_name ?? "")) {
    const path = text(input.file_path) ?? text(input.notebook_path);
    if (path === null) return null;
    for (const file of realLocations(isAbsolute(path) ? path : `${cwd}/${path}`)) {
      const repository = repositoryAt(nearestDirectory(file));
      if (repository === null || !belongsToProject(repository, projectDir)) continue;
      const denial = name === "ticket-branch"
        ? branchDenial(asRebasing(repository, settings), settings, `edit of ${file}`)
        : approvalDenial(repository, settings, file);
      if (denial !== null) return denial;
    }
    return null;
  }

  if (name === "pr-draft") {
    for (const line of commandLines(input)) {
      for (const { dir, action } of findPullRequestCalls(line, cwd, { CLAUDE_PROJECT_DIR: projectDir })) {
        if (!isDirectory(dir)) continue;
        const repository = repositoryAt(dir);
        if (repository === null || !belongsToProject(repository, projectDir)) continue;
        const denial = pullRequestDenial(repository, settings, action);
        if (denial !== null) return denial;
      }
    }
    return null;
  }

  if (name === "push") {
    for (const line of commandLines(input)) {
      for (const call of findPushes(line, cwd, { CLAUDE_PROJECT_DIR: projectDir })) {
        const question = pushQuestion(call, settings, projectDir);
        if (question !== null) return question;
      }
    }
    return null;
  }

  if (name !== "ticket-branch") return null;
  for (const line of commandLines(input)) {
    for (const { dir, flags } of findCommits(line, cwd, { CLAUDE_PROJECT_DIR: projectDir })) {
      // A directory that does not exist yet is one the command itself creates.
      if (!isDirectory(dir)) continue;
      const repository = repositoryAt(dir, flags);
      if (repository === null || !belongsToProject(repository, projectDir)) continue;
      const denial = branchDenial(repository, settings, "git commit");
      if (denial !== null) return denial;
    }
  }
  return null;
}
