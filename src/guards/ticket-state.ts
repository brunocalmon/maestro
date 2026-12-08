/**
 * The one reader of the ticket state the workflow guards judge: which
 * repository holds a path, whether it belongs to the project, which ticket
 * its branch names and what that ticket's `INDEX.md` declares. Reads only.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, readlinkSync, statSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { parse } from "yaml";
import type { WorkflowSection } from "../config/schema.js";

export interface Repository {
  /** Top of the working tree. */
  root: string;
  gitDir: string;
  /** Shared by a repository and all its linked worktrees. */
  commonDir: string;
  /** `null` when HEAD is detached. */
  branch: string | null;
  /** The branch `origin/HEAD` names, else `main` and `master`. */
  defaultBranches: string[];
}

/** `path` with every symlink followed, a dangling one included; `..` applies where the walk stands. */
export function follow(path: string, hops = 0): string {
  let current: string = sep;
  for (const part of path.split(sep)) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      current = dirname(current);
      continue;
    }
    const next = join(current, part);
    let link: string | null = null;
    try {
      link = readlinkSync(next);
    } catch {
      // Not a symlink, or not there yet.
    }
    current = link === null || hops > 40 ? next : follow(isAbsolute(link) ? link : `${current}${sep}${link}`, hops + 1);
  }
  return current;
}

/**
 * Where writing to an absolute path may land: a tool may collapse `..` in the
 * text before opening the file, or leave it to the file system.
 */
export function realLocations(path: string): string[] {
  return [...new Set([follow(resolve(path)), follow(path)])];
}

export function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

export function nearestDirectory(path: string): string {
  let current = path;
  while (!isDirectory(current) && current !== dirname(current)) current = dirname(current);
  return current;
}

/** Whether `path` is `folder` or lies under it. */
export function isInside(path: string, folder: string): boolean {
  const rest = relative(folder, path);
  return rest !== ".." && !rest.startsWith(`..${sep}`) && !isAbsolute(rest);
}

function git(dir: string, args: string[]): string | null {
  const env = { ...process.env };
  for (const name of ["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR"]) delete env[name];
  try {
    return execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", env, stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

/** The repository `git` would use in `dir`, or `null` outside a working tree. */
export function repositoryAt(dir: string, flags: string[] = []): Repository | null {
  const found = git(dir, [...flags, "rev-parse", "--show-toplevel", "--git-dir", "--git-common-dir"]);
  if (found === null) return null;
  const base = follow(resolve(dir));
  const [root, gitDir, commonDir] = found.split("\n").map((line) => follow(resolve(base, line)));
  if (!root || !gitDir || !commonDir) return null;
  const remote = git(dir, [...flags, "symbolic-ref", "--quiet", "--short", "refs/remotes/origin/HEAD"]);
  return {
    root,
    gitDir,
    commonDir,
    branch: git(dir, [...flags, "symbolic-ref", "--quiet", "--short", "HEAD"]) || null,
    defaultBranches: remote ? [remote.replace(/^origin\//, "")] : ["main", "master"],
  };
}

/** The project's own repository, one of its worktrees, or a repository inside the project directory. */
export function belongsToProject(repository: Repository, projectDir: string): boolean {
  return (
    repositoryAt(projectDir)?.commonDir === repository.commonDir ||
    isInside(repository.root, follow(resolve(projectDir)))
  );
}

/** The ticket id a branch names, or `null` when it is not a ticket branch. */
export function ticketOf(branch: string | null, settings: WorkflowSection): string | null {
  const { branch_prefix: prefix, pattern } = settings.ticket;
  if (!branch?.startsWith(prefix)) return null;
  const id = branch.slice(prefix.length);
  return new RegExp(`^(?:${pattern})$`).test(id) ? id : null;
}

export interface TicketState {
  ticket: string;
  /** `<docs.root>/<ticket>` inside the working tree. */
  folder: string;
  index: string;
  /** `status` of the front matter of `INDEX.md`, or `null` with the reason in `problem`. */
  status: string | null;
  problem: string | null;
}

function readStatus(index: string): Pick<TicketState, "status" | "problem"> {
  const none = (problem: string) => ({ status: null, problem });
  let text: string;
  try {
    text = readFileSync(index, "utf8");
  } catch {
    return none("the file is missing or cannot be read");
  }
  const block = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(\r?\n|$)/.exec(text);
  if (!block) return none("there is no front matter");
  try {
    const status: unknown = parse(block[1]!)?.status;
    return typeof status === "string" ? { status, problem: null } : none("the front matter has no status");
  } catch {
    return none("the front matter is not valid YAML");
  }
}

/** The state of the ticket a repository is on, or `null` off a ticket branch or without its folder. */
export function ticketState(repository: Repository, settings: WorkflowSection): TicketState | null {
  const ticket = ticketOf(repository.branch, settings);
  if (ticket === null) return null;
  const folder = join(repository.root, settings.docs.root, ticket);
  if (!isDirectory(folder)) return null;
  const index = join(folder, "INDEX.md");
  return { ticket, folder, index, ...readStatus(index) };
}
