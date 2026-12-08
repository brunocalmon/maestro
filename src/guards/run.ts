/**
 * The rules behind the `guard-ticket-branch` and `guard-approval-gate` hooks.
 * Each hook script hands the event it received to `maestro guard <name>`.
 */
import { isAbsolute, join } from "node:path";
import type { WorkflowSection } from "../config/schema.js";
import { readWorkflow } from "../config/workflow.js";
import { findCommits } from "./shell-commits.js";
import {
  belongsToProject, isDirectory, isInside, nearestDirectory, realLocations, repositoryAt, ticketOf, ticketState,
  type Repository,
} from "./ticket-state.js";

export const GUARDS = ["ticket-branch", "approval-gate"] as const;
export type GuardName = (typeof GUARDS)[number];

const EDIT_TOOLS = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);
const SHELL_LANGUAGES = new Set(["shell", "bash", "sh", "zsh"]);
const APPROVED = ["APPROVED", "IMPLEMENTING", "VERIFYING", "DONE"];

interface HookEvent {
  tool_name?: string;
  cwd?: string;
  tool_input?: Record<string, unknown>;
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

/** The reason to refuse the event, or `null` to allow it. */
export function runGuard(name: GuardName, rawEvent: string, projectDir: string): string | null {
  const { settings } = readWorkflow(projectDir);
  if (!settings.enabled) return null;
  const event = JSON.parse(rawEvent) as HookEvent;
  const input = event.tool_input ?? {};
  const cwd = text(input.cwd) ?? text(event.cwd) ?? process.cwd();

  if (EDIT_TOOLS.has(event.tool_name ?? "")) {
    const path = text(input.file_path) ?? text(input.notebook_path);
    if (path === null) return null;
    for (const file of realLocations(isAbsolute(path) ? path : `${cwd}/${path}`)) {
      const repository = repositoryAt(nearestDirectory(file));
      if (repository === null || !belongsToProject(repository, projectDir)) continue;
      const denial = name === "ticket-branch"
        ? branchDenial(repository, settings, `edit of ${file}`)
        : approvalDenial(repository, settings, file);
      if (denial !== null) return denial;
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
