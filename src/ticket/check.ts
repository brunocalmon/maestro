import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { oldLayoutFail, oldLayoutTickets, outsideLayout } from "../docs/scan.js";
import { readWorkflow } from "../config/workflow.js";
import { fail, git, ok, realPath, warn, type Outcome, type Step } from "../task/shell.js";
import { isReadableFile, readText, ticketDir, type Context } from "./context.js";
import { frontMatter, nextSessionBlock, phaseStates, readProgress, type Progress } from "./files.js";

const FILES = ["INDEX.md", "LOGBOOK.md", "PROGRESS.yaml", "NEXT-SESSION.md"] as const;
const notChecked = (id: string, why: string): Step => warn(id, `not checked: ${why}`);

/** T1: the front matter of INDEX.md names this ticket and a valid mode. A file that is there but cannot be read is a FAIL. */
function checkIndex(dir: string, id: string): Step {
  const text = readText(join(dir, "INDEX.md"));
  if (text === null) return fail("T1", "INDEX.md is not a readable file");
  const front = frontMatter(text);
  if (typeof front === "string") return fail("T1", `INDEX.md: ${front}`);
  if (front.ticket === undefined) return fail("T1", "INDEX.md front matter has no ticket line");
  if (front.ticket !== id) return fail("T1", `INDEX.md: ticket is ${front.ticket}, expected ${id}`);
  if (front.mode === undefined) return fail("T1", "INDEX.md front matter has no mode line");
  if (front.mode !== "full" && front.mode !== "local") return fail("T1", `INDEX.md: mode is ${front.mode}, expected full or local`);
  return ok("T1", `INDEX.md: ticket ${id}, mode ${front.mode}`);
}

/** Default branch: the one origin/HEAD points to, else main. */
function defaultBranch(top: string): string {
  const head = git(top, "symbolic-ref", "-q", "--short", "refs/remotes/origin/HEAD");
  return head.status === 0 && head.stdout.startsWith("origin/") ? head.stdout.slice("origin/".length) : "main";
}

/** G1: HEAD is on a named branch that exists. */
function checkBranch(top: string): Step {
  const branch = git(top, "symbolic-ref", "-q", "--short", "HEAD");
  if (branch.status !== 0) return warn("G1", "HEAD is detached; there is no branch to check");
  const exists = git(top, "rev-parse", "--verify", "--quiet", `refs/heads/${branch.stdout}`).status === 0;
  return exists ? ok("G1", `branch ${branch.stdout} exists`) : warn("G1", `branch ${branch.stdout} does not exist yet (no commit)`);
}

/** G2: this working tree is a registered worktree that is not prunable. */
function checkWorktree(top: string): Step {
  const list = git(top, "worktree", "list", "--porcelain");
  if (list.status !== 0) return warn("G2", "could not list the worktrees");
  const mine = list.stdout.split("\n\n").find((block) => realPath(block.split("\n")[0]!.replace(/^worktree /, "")) === realPath(top));
  if (mine === undefined) return warn("G2", "this worktree is not registered in git worktree list");
  return mine.split("\n").some((l) => l === "prunable" || l.startsWith("prunable ")) ? warn("G2", "this worktree is registered as prunable") : ok("G2", "worktree is registered");
}

/** G3: for each done phase, no local branch named after it is unmerged into the default branch. */
function checkBranches(top: string, phases: readonly number[]): Step[] {
  const base = defaultBranch(top);
  const unmerged = git(top, "branch", "--no-merged", base, "--format=%(refname:short)");
  if (unmerged.status !== 0) return [notChecked("G3", `cannot compare with the default branch ${base}`)];
  const names = unmerged.stdout.split("\n").filter((n) => n !== "");
  const steps = phases.flatMap((n) => {
    const re = new RegExp(`(^|[/-])phase-?${n}($|[/-])`, "i");
    return names.filter((name) => re.test(name)).map((name) => warn("G3", `phase ${n} is done but branch ${name} is not merged into ${base}`));
  });
  return steps.length > 0 ? steps : [ok("G3", `no done phase has a branch unmerged into ${base}`)];
}

/** L1: each done phase is mentioned by a dated entry of LOGBOOK.md. */
function checkLogbook(logbook: string, phases: readonly number[]): Step[] {
  const entries: string[][] = [];
  let open: string[] | null = null;
  for (const line of logbook.split("\n")) {
    if (/^## [0-9]{4}-[0-9]{2}-[0-9]{2}/.test(line)) entries.push((open = [line]));
    else if (line.startsWith("## ")) open = null;
    else open?.push(line);
  }
  const texts = entries.map((e) => e.join("\n"));
  const missing = phases.filter((n) => !texts.some((t) => new RegExp(`\\bphase[ -]?${n}\\b`, "i").test(t)));
  if (missing.length === 0) return [ok("L1", "every done phase is mentioned in a dated LOGBOOK.md entry")];
  return missing.map((n) => warn("L1", `phase ${n} is done in PROGRESS.yaml but LOGBOOK.md has no dated entry that mentions it; the LOGBOOK wins`));
}

/** A line that cites a place outside the repository: /tmp/, /var/tmp/, a scratchpad path, `mktemp` or a `~/` path that is not a dot-directory (`~/.claude`, `~/.config` name configuration, not evidence). */
const OUTSIDE = /(^|[^\w.-])(\/tmp\/|\/var\/tmp\/|~\/(?!\.))|\/scratchpad\b|\bmktemp\b(?! -d\b)/;
/** A line that only says what `/tmp` is for (logs, clones, command output) or names the tool that prints the directory. It is not evidence. */
const DISPOSABLE = /\b(logs?|clones?|command output)\b|maestro task tmp/i;
/** A line that forbids or instructs (never, do not, don't, must not, no ..., without) states a rule, not evidence. */
const PROHIBITION = /\b(never|do not|don't|must not|no|without)\b/i;

/** The record files O1 reads: *.md, *.yaml and *.yml in the ticket folder and in its delegations/, as names relative to it. */
function recordFiles(dir: string): string[] | null {
  try {
    const own = readdirSync(dir).filter((n) => /\.(md|ya?ml)$/.test(n));
    const sub = existsSync(join(dir, "delegations")) ? readdirSync(join(dir, "delegations")).filter((n) => /\.(md|ya?ml)$/.test(n)).map((n) => `delegations/${n}`) : [];
    return [...own, ...sub].sort();
  } catch {
    return null;
  }
}

/**
 * O1: no record of the ticket cites evidence kept outside the repository (FIND-INT-063, working agreement 15).
 * Flags a line with /tmp/, /var/tmp/, `~/`, a scratchpad path or `mktemp`, except a line that says logs, clones or command output, or names `maestro task tmp`,
 * a line that forbids or instructs (never, do not, don't, must not, no, without), a bare `mktemp -d` mention, and `~/` followed by a dot (a configuration directory).
 * A fenced block is not treated apart: it is flagged like any other line. One WARN per file with its first such line; never a FAIL.
 */
function checkOutside(dir: string): Step[] {
  const files = recordFiles(dir);
  if (files === null) return [notChecked("O1", "the ticket folder cannot be listed")];
  const steps: Step[] = [];
  for (const file of files) {
    const text = readText(join(dir, file));
    if (text === null) {
      steps.push(notChecked("O1", `${file} not a readable file`));
      continue;
    }
    const at = text.split("\n").findIndex((line) => OUTSIDE.test(line) && !DISPOSABLE.test(line) && !PROHIBITION.test(line));
    if (at >= 0) steps.push(warn("O1", `${file}:${at + 1} cites evidence outside the repository (/tmp, scratchpad, mktemp or ~/); truth stays in the repository`));
  }
  return steps.length > 0 ? steps : [ok("O1", "no record cites evidence outside the repository")];
}

/**
 * S1: the docs root has the layout of ADR 0028. FAIL in the old layout (a ticket at `<docs.root>/<ticket>/`), with the command that migrates it;
 * WARN for each folder or loose file outside the ten kinds and for a tracked `findings/` at the repository root; never a FAIL for those.
 */
function checkLayout(ctx: Context): Step[] {
  const docs = readWorkflow(ctx.top).settings.docs;
  const old = oldLayoutTickets(ctx.top, docs, ctx.pattern);
  if (old.length > 0) return [fail("S1", oldLayoutFail(docs, old))];
  const outside = outsideLayout(ctx.top, docs);
  return outside.length === 0
    ? [ok("S1", `layout: ${ctx.docsRoot}/ holds only the kinds and README.md`)]
    : outside.map((path) => warn("S1", `${path} is outside the layout (a new kind enters by ADR 0028; see \`maestro docs init\`)`));
}

/** `maestro ticket check`: every step runs; a step whose input failed earlier prints `not checked`. Read only. */
export function checkTicket(ctx: Context, id: string): Outcome {
  const dir = ticketDir(ctx, id);
  const missing = FILES.filter((f) => !existsSync(join(dir, f)));
  const unreadable = FILES.filter((f) => !missing.includes(f) && !isReadableFile(join(dir, f)));
  const lack = (...files: string[]): string | null => {
    const absent = files.filter((f) => missing.includes(f as (typeof FILES)[number]));
    if (absent.length > 0) return `${absent.join(", ")} missing`;
    const bad = files.filter((f) => unreadable.includes(f as (typeof FILES)[number]));
    return bad.length === 0 ? null : `${bad.join(", ")} not a readable file`;
  };
  const steps: Step[] = [];
  const stop = missing.includes("INDEX.md") ? lack("INDEX.md") : null;
  steps.push(stop === null ? checkIndex(dir, id) : notChecked("T1", stop));
  const t2 = [...(missing.length > 0 ? [`missing: ${missing.join(", ")}`] : []), ...(unreadable.length > 0 ? [`not a readable file: ${unreadable.join(", ")}`] : [])];
  steps.push(t2.length === 0 ? ok("T2", "required files exist") : fail("T2", t2.join("; ")));

  let progress: Progress | null = null;
  const noProgress = lack("PROGRESS.yaml");
  if (noProgress !== null) steps.push(notChecked("T3", noProgress));
  else {
    const read = readProgress(readText(join(dir, "PROGRESS.yaml")) ?? "", id);
    if (typeof read === "string") steps.push(fail("T3", `PROGRESS.yaml is invalid: ${read}`));
    else {
      progress = read;
      steps.push(ok("T3", `PROGRESS.yaml valid, ${read.entries.length} entries`));
    }
  }

  const noNext = lack("NEXT-SESSION.md");
  if (noNext !== null) steps.push(notChecked("T4", noNext));
  else {
    const block = nextSessionBlock(readText(join(dir, "NEXT-SESSION.md")) ?? "");
    steps.push("why" in block ? fail("T4", `NEXT-SESSION.md ${block.why}`) : ok("T4", "NEXT-SESSION.md has its two markers"));
  }

  steps.push(checkBranch(ctx.top), checkWorktree(ctx.top));
  const done = progress === null ? [] : phaseStates(progress.entries).filter((p) => p.state === "done").map((p) => p.phase);
  const whyNot = progress === null ? "PROGRESS.yaml is missing or invalid" : null;
  steps.push(...(whyNot === null ? checkBranches(ctx.top, done) : [notChecked("G3", whyNot)]));
  const noLogbook = lack("LOGBOOK.md");
  if (whyNot !== null || noLogbook !== null) steps.push(notChecked("L1", whyNot ?? noLogbook ?? ""));
  else steps.push(...checkLogbook(readText(join(dir, "LOGBOOK.md")) ?? "", done));

  steps.push(...checkOutside(dir));
  steps.push(...checkLayout(ctx));

  const count = (prefix: string): number => steps.filter((s) => s.line.startsWith(`${prefix} `)).length;
  const failures = count("FAIL");
  const summary = `check: ${count("OK")} OK, ${count("WARN")} WARN, ${failures} FAIL`;
  return { output: [...steps.map((s) => s.line), summary].join("\n"), exitCode: failures === 0 ? 0 : 1 };
}
