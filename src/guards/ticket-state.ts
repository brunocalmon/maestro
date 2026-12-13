/**
 * The one reader of the ticket state the workflow guards judge: which
 * repository holds a path, whether it belongs to the project, which ticket
 * its branch names, what that ticket's `INDEX.md` declares, what its records
 * say about verification and what changed in the working tree and in the
 * branch. Reads only.
 */
import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync, readlinkSync, statSync, type BigIntStats } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { parse } from "yaml";
import type { WorkflowSection } from "../config/schema.js";
import { ticketPath } from "../docs/layout.js";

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

/** The output of `git` as it is; throws when the command fails. */
function gitOutput(dir: string, args: string[]): string {
  const env = { ...process.env };
  for (const name of ["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR"]) delete env[name];
  return execFileSync("git", ["-C", dir, ...args], {
    encoding: "utf8", env, maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"],
  });
}

function git(dir: string, args: string[]): string | null {
  try {
    return gitOutput(dir, args).trim();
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

/** The branch a stopped rebase will move, or `null` without one. */
export function rebasedBranch(repository: Repository): string | null {
  for (const state of ["rebase-merge", "rebase-apply"]) {
    try {
      const ref = readFileSync(join(repository.gitDir, state, "head-name"), "utf8").trim();
      if (ref.startsWith("refs/heads/")) return ref.slice("refs/heads/".length);
    } catch {
      // No rebase of this kind.
    }
  }
  return null;
}

export interface Change {
  /** Relative to the top of the working tree. */
  path: string;
  /** The name it had, when renamed. */
  from: string | null;
}

/** Every uncommitted or untracked file that is not ignored. */
export function uncommittedChanges(repository: Repository): Change[] {
  const fields = gitOutput(repository.root, ["--no-optional-locks", "status", "--porcelain", "-z", "--untracked-files=all"]).split("\0");
  const changes: Change[] = [];
  for (let i = 0; i < fields.length; i++) {
    const entry = fields[i]!;
    if (entry === "") continue;
    const code = entry.slice(0, 2);
    // A rename or a copy is followed by the name it came from.
    const origin = /[RC]/.test(code) ? fields[++i]! : null;
    changes.push({ path: entry.slice(3), from: code.includes("R") ? origin : null });
  }
  return changes;
}

function statOf(path: string): BigIntStats | null {
  try {
    return lstatSync(path, { bigint: true });
  } catch {
    return null;
  }
}

const latest = (...times: bigint[]): bigint => times.reduce((a, b) => (a > b ? a : b));

/**
 * Whether `change` happened after `file` was last written. A deletion or a
 * rename leaves its time only on the folder; `file`'s change time counts
 * there too, so that writing it by renaming over it is not read as older.
 */
export function isNewerThan(repository: Repository, change: Change, file: string): boolean {
  const reference = statOf(file);
  if (reference === null) return true;
  const path = join(repository.root, change.path);
  const own = statOf(path);
  if (own !== null && own.mtimeNs > reference.mtimeNs) return true;
  const gone = own === null ? [path] : [];
  if (change.from !== null) gone.push(path, join(repository.root, change.from));
  const written = latest(reference.mtimeNs, reference.ctimeNs);
  return gone.some((name) => (statOf(nearestDirectory(dirname(name)))?.mtimeNs ?? 0n) > written);
}

/** The default branches that exist, local and of `origin`. */
function baseRefs({ root, defaultBranches }: Repository): string[] {
  return defaultBranches
    .flatMap((name) => [`refs/heads/${name}`, `refs/remotes/origin/${name}`])
    .filter((ref) => git(root, ["rev-parse", "--verify", "--quiet", ref]) !== null);
}

/** Whether a commit of this branch, one no default branch holds, touched `file`. */
export function committedOwn(repository: Repository, file: string): boolean {
  const { root } = repository;
  if (!isInside(file, root) || git(root, ["rev-parse", "--verify", "--quiet", "HEAD"]) === null) return false;
  return Boolean(git(root, ["rev-list", "-1", "HEAD", "--not", ...baseRefs(repository), "--", `:(top,literal)${relative(root, file)}`]));
}

/**
 * The files other than `file` changed by commits of this branch made after the
 * last one that touched `file`. A commit of this branch is one no default
 * branch holds; merge commits are not read. Empty when git ignores `file`.
 */
export function committedAfter(repository: Repository, file: string): string[] {
  const { root } = repository;
  const path = relative(root, file);
  if (!isInside(file, root) || git(root, ["check-ignore", "-q", "--", path]) !== null) return [];
  if (git(root, ["rev-parse", "--verify", "--quiet", "HEAD"]) === null) return [];
  const bases = baseRefs(repository);
  const spec = `:(top,literal)${path}`;
  const last = gitOutput(root, ["rev-list", "-1", "HEAD", "--not", ...bases, "--", spec]).trim();
  const names = gitOutput(root, [
    "log", "--no-merges", "--no-renames", "--name-only", "--format=", "-z", "HEAD",
    "--not", ...bases, ...(last ? [last] : []), "--",
  ]);
  return [...new Set(names.split("\0").map((name) => name.replace(/^\n+/, "")))].filter((name) => name !== "" && name !== path);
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
  /** `<docs.root>/tickets/<ticket>` inside the working tree. */
  folder: string;
  index: string;
  /** `status` of the front matter of `INDEX.md`, or `null` with the reason in `problem`. */
  status: string | null;
  problem: string | null;
  /** `mode` of the same front matter, or `null` without one. */
  mode: string | null;
}

/** The text of a record of the ticket, or `null` when it is missing or cannot be read. */
export function readRecord(path: string): string | null {
  try {
    // A FIFO or a device would block the read: only a regular file is opened.
    if (!statSync(path).isFile()) return null;
    return readFileSync(path, "utf8");
  } catch {
    return null;
  }
}

function readIndex(index: string): Pick<TicketState, "status" | "problem" | "mode"> {
  const none = (problem: string) => ({ status: null, problem, mode: null });
  const text = readRecord(index);
  if (text === null) return none("the file is missing or cannot be read");
  const block = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(\r?\n|$)/.exec(text);
  if (!block) return none("there is no front matter");
  try {
    const data = parse(block[1]!);
    const status: unknown = data?.status;
    const mode: string | null = typeof data?.mode === "string" ? data.mode : null;
    return typeof status === "string" ? { status, problem: null, mode } : { ...none("the front matter has no status"), mode };
  } catch {
    return none("the front matter is not valid YAML");
  }
}

/** The state of the ticket a repository is on, or `null` off a ticket branch or without its folder. */
export function ticketState(repository: Repository, settings: WorkflowSection): TicketState | null {
  const ticket = ticketOf(repository.branch, settings);
  if (ticket === null) return null;
  const folder = ticketPath(repository.root, settings.docs.root, ticket);
  if (!isDirectory(folder)) return null;
  const index = join(folder, "INDEX.md");
  return { ticket, folder, index, ...readIndex(index) };
}

/**
 * The lines of a Markdown text as the record readers see them: a comment is
 * blank, and a line of a fenced block keeps its place but is neither a heading
 * nor a list item.
 */
export function markdownLines(text: string): string[] {
  let fence: string | null = null;
  let comment = false;
  return text.replace(/^\uFEFF/, "").split(/\r?\n/).map((line) => {
    if (fence !== null) {
      const end = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line)?.[1];
      if (end?.startsWith(fence)) fence = null;
      return "(fenced)";
    }
    if (comment) {
      comment = !line.includes("-->");
      return "";
    }
    const open = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (open !== undefined) {
      fence = open;
      return "(fenced)";
    }
    const shown = line.replace(/<!--.*?-->/g, "");
    if (!/^\s*<!--/.test(shown)) return shown.trimEnd();
    comment = true;
    return "";
  });
}

/** The sections whose `##` heading matches, each up to the next heading of its level or above. */
export function sections(text: string, heading: RegExp): { heading: string; lines: string[] }[] {
  const found: { heading: string; lines: string[] }[] = [];
  let current: string[] | null = null;
  for (const line of markdownLines(text)) {
    if (/^ {0,3}#{1,2}(\s|$)/.test(line)) {
      const title = /^ {0,3}##\s+(.*)$/.exec(line)?.[1];
      current = null;
      if (title !== undefined && heading.test(title)) found.push({ heading: line.trim(), lines: (current = []) });
    } else current?.push(line);
  }
  return found;
}

/** Whether a value says something: the `<placeholder>` of a template and bare punctuation do not. */
export function isFilled(value: string): boolean {
  return /[\p{L}\p{N}]/u.test(value.replace(/<[^<>]*>/g, ""));
}

/** The last `## Round N — verification` section of an `AUDIT.md` and its last line, or `null` without one. */
export function lastVerification(audit: string): { heading: string; end: string } | null {
  const round = sections(audit, /^Round\s+\d+\s*[—–-]\s*verification\b/i).at(-1);
  if (!round) return null;
  return { heading: round.heading, end: round.lines.map((line) => line.trim()).filter(Boolean).at(-1) ?? "" };
}

export const cellsOf = (line: string): string[] => line.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((cell) => cell.trim());

/** One `## Orchestration plan` section of an `AUDIT.md`. */
export interface OrchestrationPlan {
  /** The filled table rows, each cell under its column name in lower case. */
  rows: Record<string, string>[];
  /** Whether a table has a filled row under its header. */
  filled: boolean;
  /** The value of the last `**Decision:**` line. */
  decision: string | null;
}

/** Every `## Orchestration plan` section, in order. A row with a cell that is still a `<placeholder>` is not filled. */
export function orchestrationPlans(audit: string): OrchestrationPlan[] {
  return sections(audit, /^Orchestration plan\b/i).map(({ lines }) => {
    const rows: Record<string, string>[] = [];
    let columns: string[] | null = null;
    let decision: string | null = null;
    for (const line of lines.map((each) => each.trim())) {
      decision = /^\*\*Decision:\*\*(.*)$/i.exec(line)?.[1]?.trim() ?? decision;
      if (!line.startsWith("|")) {
        columns = null;
        continue;
      }
      const cells = cellsOf(line);
      if (columns === null) columns = cells.map((cell) => cell.toLowerCase());
      else if (cells.some(isFilled) && !cells.some((cell) => /^<[^<>]*>$/.test(cell))) {
        rows.push(Object.fromEntries(columns.map((column, at) => [column, cells[at] ?? ""])));
      }
    }
    return { rows, filled: rows.length > 0, decision };
  });
}

/** The last `## Orchestration plan` section, the one that decides whether there is an approval, or `null` without one. */
export function orchestrationPlan(audit: string): OrchestrationPlan | null {
  return orchestrationPlans(audit).at(-1) ?? null;
}

/** The word `approved` alone, or followed by one of `,` `.` `;` `:`, by `—` (after optional spaces), or by a space and `by`, `on` or `per`. */
const APPROVAL = /^approved(?:$|[,.;:]|\s*—|\s+(?:by|on|per)(?![\p{L}\p{N}_]))/iu;
const APPROVAL_WORDING = "\"approved\", \"approved,\" (or . ; :), \"approved —\" (the dash may follow after spaces), \"approved by\", \"approved on\" or \"approved per\"";

/** Whether the plan's `**Decision:**` line approves it. */
export const isApproved = (plan: OrchestrationPlan): boolean => plan.decision !== null && APPROVAL.test(plan.decision);

/** What the ticket's `AUDIT.md` lacks to show an approved plan, or `null` when it shows one. */
export function planObstacle(file: string): string | null {
  const audit = readRecord(file);
  if (audit === null) return "the file is missing or cannot be read";
  const plan = orchestrationPlan(audit);
  if (plan === null) return "there is no \"## Orchestration plan\" section";
  if (!plan.filled) return "the \"## Orchestration plan\" section has no filled row in its table";
  if (plan.decision === null) return "the \"## Orchestration plan\" section has no \"**Decision:**\" line";
  return isApproved(plan) ? null : `the line "**Decision:** ${plan.decision}" is not "approved" alone or followed as ${APPROVAL_WORDING}`;
}

/** Whether a table under `## Skips and overrides` records, with a reason, a skip or override of the verification. */
export function recordsVerificationSkip(audit: string): boolean {
  return sections(audit, /^Skips and overrides$/i).some(({ lines }) => {
    let columns: { what: number; reason: number } | null = null;
    return lines.some((line) => {
      if (!line.trim().startsWith("|")) {
        columns = null;
        return false;
      }
      const cells = cellsOf(line);
      if (columns === null) {
        const names = cells.map((cell) => cell.toLowerCase());
        columns = { what: names.indexOf("skip or override"), reason: names.indexOf("reason") };
        return false;
      }
      return /^(skip|override) verification\b/i.test(cells[columns.what] ?? "") && isFilled(cells[columns.reason] ?? "");
    });
  });
}

/** The list items of the last `## Delivery checklist` section of a `LOGBOOK.md`, or `null` without one. */
export function deliveryChecklist(logbook: string): string[] | null {
  const checklist = sections(logbook, /^Delivery checklist\b/i).at(-1);
  if (!checklist) return null;
  // A nested line without a box is detail of the item above it.
  return checklist.lines.filter((line) => /^ ?([-*+]|\d+[.)])\s|^\s*([-*+]|\d+[.)])\s+\[.?\]/.test(line)).map((line) => line.trim());
}
