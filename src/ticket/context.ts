import { closeSync, existsSync, openSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { readWorkflow } from "../config/workflow.js";
import { git, type Outcome } from "../task/shell.js";
import { MIGRATE_HINT, oldLayoutHint, ticketFolder, ticketPath } from "../docs/layout.js";

/** Where the ticket commands work: the git working tree and what `workflow` says about tickets and docs. */
export interface Context {
  top: string;
  /** `workflow.docs.root` as written, for messages. */
  docsRoot: string;
  pattern: RegExp;
  branchPrefix: string;
}

export const REFUSED_OUTSIDE_GIT = "not inside a git working tree; run maestro ticket from a worktree of the project";

/** The context of the working tree holding `cwd`, or null outside one. */
export function loadContext(cwd: string): Context | null {
  const top = git(cwd, "rev-parse", "--show-toplevel");
  if (top.status !== 0 || top.stdout === "") return null;
  const { ticket, docs } = readWorkflow(top.stdout).settings;
  return { top: top.stdout, docsRoot: docs.root, pattern: new RegExp(ticket.pattern), branchPrefix: ticket.branch_prefix };
}

/**
 * True when the whole of `text` is one match of the ticket pattern and is one safe folder name:
 * whatever the pattern allows, an id with a separator, `.` or `..` would leave the docs root.
 */
export const isTicketId = (ctx: Context, text: string): boolean =>
  ctx.pattern.exec(text)?.[0] === text && text !== "" && text !== "." && text !== ".." && !text.includes("/") && !text.includes("\\");

/** True when `path` is a regular file (a symlink to one counts) that can be opened for reading. */
export function isReadableFile(path: string): boolean {
  try {
    if (!statSync(path).isFile()) return false;
    closeSync(openSync(path, "r"));
    return true;
  } catch {
    return false;
  }
}

/** Why `path` could not be read: absent, or there but not a readable regular file. */
export const unreadableWhy = (path: string): string => (existsSync(path) ? "not a readable file" : "file missing");

export const docsDir = (ctx: Context): string => join(ctx.top, ctx.docsRoot);
/** The folder holding the tickets: `<docs.root>/tickets`. */
export const ticketsDir = (ctx: Context): string => join(docsDir(ctx), "tickets");
/** A hint when the ticket `id` is at the old place (`<docs.root>/<id>/`), else an empty string. */
export const oldLayoutNote = (ctx: Context, id: string): string => (existsSync(join(docsDir(ctx), id, "INDEX.md")) ? `; ${oldLayoutHint(ctx.docsRoot, id)}` : "");
export const ticketDir = (ctx: Context, id: string): string => ticketPath(ctx.top, ctx.docsRoot, id);
/** The path of a file of the ticket folder, as shown in messages. */
export const shownPath = (ctx: Context, id: string, file: string): string => `${ticketFolder(ctx.docsRoot, id)}/${file}`;

/** The text of a regular file (a symlink to one counts), or null when it cannot be read. A FIFO or device is never opened: opening a FIFO blocks. */
export function readText(path: string): string | null {
  try {
    if (!statSync(path).isFile()) return null;
    return readFileSync(path, "utf8");
  } catch {
    return null;
  }
}

const usage = (text: string, why: string): Outcome => ({ output: `${text}\n\n${why}`, exitCode: 2 });

/** The ticket folders under the docs root: names matching the pattern that hold an INDEX.md. */
function candidates(ctx: Context): string[] {
  try {
    return readdirSync(ticketsDir(ctx)).filter((name) => isTicketId(ctx, name) && existsSync(join(ticketDir(ctx, name), "INDEX.md"))).sort();
  } catch {
    return [];
  }
}

/** A hint when the docs root holds a ticket folder of the old layout, else an empty string. */
function oldLayoutAnywhere(ctx: Context): string {
  try {
    const old = readdirSync(docsDir(ctx)).filter((name) => isTicketId(ctx, name) && existsSync(join(docsDir(ctx), name, "INDEX.md"))).sort();
    return old.length === 0 ? "" : `; the old layout has ${old.map((n) => `${ctx.docsRoot}/${n}/`).join(", ")}; ${MIGRATE_HINT}`;
  } catch {
    return "";
  }
}

/** The id from `--ticket`, the branch or the single folder (ADR 0027, "How the ticket id is found"); an Outcome when it cannot be found. */
export function resolveTicket(ctx: Context, flag: string | undefined, usageText: string): string | Outcome {
  if (flag !== undefined) {
    if (!isTicketId(ctx, flag)) return usage(usageText, `"${flag}" does not match the ticket pattern ${ctx.pattern.source}`);
    if (!existsSync(ticketDir(ctx, flag))) return { output: `FAIL R1 ${ticketFolder(ctx.docsRoot, flag)}/ does not exist${oldLayoutNote(ctx, flag) || `; run maestro ticket init --ticket ${flag} --mode full|local`}`, exitCode: 1 };
    return flag;
  }
  const branch = git(ctx.top, "symbolic-ref", "-q", "--short", "HEAD");
  if (branch.status === 0 && branch.stdout.startsWith(ctx.branchPrefix)) {
    const rest = branch.stdout.slice(ctx.branchPrefix.length);
    if (isTicketId(ctx, rest) && existsSync(ticketDir(ctx, rest))) return rest;
  }
  const found = candidates(ctx);
  if (found.length === 1) return found[0]!;
  const tickets = `${ctx.docsRoot}/tickets/`;
  const why = found.length === 0 ? `no ticket folder under ${tickets}` : `more than one ticket folder under ${tickets}: ${found.join(", ")}`;
  return usage(usageText, `${why}${found.length === 0 ? oldLayoutAnywhere(ctx) : ""}; pass --ticket <id>`);
}
