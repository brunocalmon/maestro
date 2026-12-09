import { join } from "node:path";
import { git, realPath, type Outcome } from "../task/shell.js";
import { readText, shownPath, ticketDir, unreadableWhy, type Context } from "./context.js";
import { frontMatter, nextSessionBlock, phaseStates, readProgress } from "./files.js";

const unknown = (file: string, why: string): string => `unknown (${file}: ${why})`;
const list = (items: readonly string[], separator: string): string => (items.length === 0 ? "none" : items.join(separator));

/** A front matter value of INDEX.md, or `unknown (...)`. */
function indexValue(index: Record<string, string> | string, key: string, file: string): string {
  if (typeof index === "string") return unknown(file, index);
  const value = index[key];
  return value === undefined ? unknown(file, `no ${key} line`) : value === "" ? unknown(file, `${key} is empty`) : value;
}

/** The Done, Now and Next lines from PROGRESS.yaml, or three `unknown` lines. */
function phaseLines(ctx: Context, id: string): string[] {
  const file = shownPath(ctx, id, "PROGRESS.yaml");
  const path = join(ticketDir(ctx, id), "PROGRESS.yaml");
  const text = readText(path);
  const progress = text === null ? unreadableWhy(path) : readProgress(text, id);
  if (typeof progress === "string") return ["Done:", "Now: ", "Next:"].map((label) => `${label} ${unknown(file, progress)}`);
  const phases = phaseStates(progress.entries);
  const done = phases.filter((p) => p.state === "done").map((p) => `phase ${p.phase}`);
  const now = phases.filter((p) => p.state === "in-progress").map((p) => `phase ${p.phase} (${p.entries.map((e) => `${e.category}: ${e.status}`).join(", ")})`);
  const next = phases.find((p) => p.state === "pending");
  return [`Done: ${list(done, ", ")}`, `Now:  ${list(now, "; ")}`, `Next: ${next === undefined ? "none" : `phase ${next.phase}`}`];
}

/** The prompt block of NEXT-SESSION.md without its leading and trailing blank lines, or one `unknown` line. */
function promptLines(ctx: Context, id: string): string[] {
  const file = shownPath(ctx, id, "NEXT-SESSION.md");
  const path = join(ticketDir(ctx, id), "NEXT-SESSION.md");
  const text = readText(path);
  if (text === null) return [unknown(file, unreadableWhy(path))];
  const block = nextSessionBlock(text);
  if ("why" in block) return [unknown(file, block.why)];
  const lines = block.lines;
  const first = lines.findIndex((l) => l.trim() !== "");
  if (first < 0) return [unknown(file, "the block is empty")];
  let last = lines.length - 1;
  while (lines[last]!.trim() === "") last--;
  return lines.slice(first, last + 1);
}

/** `maestro ticket status`: the Wayfinder. Read only; what cannot be read is `unknown`, never guessed. */
export function ticketStatus(ctx: Context, id: string): Outcome {
  const file = shownPath(ctx, id, "INDEX.md");
  const path = join(ticketDir(ctx, id), "INDEX.md");
  const text = readText(path);
  const index = text === null ? unreadableWhy(path) : frontMatter(text);
  const branch = git(ctx.top, "symbolic-ref", "-q", "--short", "HEAD");
  const linked = git(ctx.top, "rev-parse", "--git-dir").stdout !== git(ctx.top, "rev-parse", "--git-common-dir").stdout;
  const changed = git(ctx.top, "status", "--porcelain").stdout.split("\n").filter((l) => l !== "").length;
  const fact = (label: string, value: string): string => `${label}:`.padEnd(12) + value;
  const lines = [
    `Wayfinder - ${id}`,
    fact("Ticket", indexValue(index, "ticket", file)),
    fact("Mode", indexValue(index, "mode", file)),
    fact("Status", indexValue(index, "status", file)),
    fact("Branch", branch.status === 0 && branch.stdout !== "" ? branch.stdout : "unknown (git: detached HEAD)"),
    fact("Worktree", `${realPath(ctx.top)} (${linked ? "linked" : "primary"})`),
    fact("Clean tree", changed === 0 ? "yes" : `no (${changed} changed)`),
    "",
    ...phaseLines(ctx, id),
    "",
    `Next-session prompt (${shownPath(ctx, id, "NEXT-SESSION.md")}):`,
    ...promptLines(ctx, id),
  ];
  return { output: lines.join("\n"), exitCode: 0 };
}
