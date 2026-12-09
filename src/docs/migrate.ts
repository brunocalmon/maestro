import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { readWorkflow } from "../config/workflow.js";
import { git, type Outcome } from "../task/shell.js";
import { createLayout } from "./init.js";
import { FINDINGS_PARTS, KINDS, ROOT_FILE, TEMPLATE_DIR, type DocsSettings } from "./layout.js";

/** One `git mv`, both paths relative to the working tree. */
interface Move {
  from: string;
  to: string;
  /** The destination exists as folders only (an `init` scaffold with no file): removed before the move. */
  scaffold: boolean;
}

interface Plan {
  moves: Move[];
  /** What makes the migration refuse: id M2 (the layout) or M3 (a collision), with the reason. */
  refusals: { id: string; reason: string }[];
  /** The same findings when there is nothing to move: reported, not refused. */
  strays: string[];
  tickets: string[];
  findingsMoved: boolean;
  templateMoved: boolean;
}

const MD_LIKE = /\.(md|yaml|yml)$/;
const SKIPPED = new Set(["node_modules", ".git", "dist"]);

const exists = (path: string): boolean => {
  try {
    lstatSync(path);
    return true;
  } catch {
    return false;
  }
};
const isDir = (path: string): boolean => {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
};
/** True when a file or symlink lies anywhere under `dir`. */
const hasFiles = (dir: string): boolean =>
  readdirSync(dir, { withFileTypes: true }).some((e) => (e.isDirectory() ? hasFiles(join(dir, e.name)) : true));
const escapeRe = (text: string): string => text.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&");
const rel = (top: string, abs: string): string => relative(top, abs).split(sep).join("/");

/** The tracked files under `folder` (relative to `top`), as paths relative to `top`. */
function tracked(top: string, folder: string): string[] {
  const r = git(top, "-c", "core.quotepath=off", "ls-files", "--", folder);
  return r.status === 0 && r.stdout !== "" ? r.stdout.split("\n") : [];
}

function plan(top: string, docs: DocsSettings, pattern: string): Plan {
  const p: Plan = { moves: [], refusals: [], strays: [], tickets: [], findingsMoved: false, templateMoved: false };
  const isTicket = new RegExp(`^(?:${pattern})$`);
  const prefix = `${docs.root}/`;
  const adrSegment = docs.adr.startsWith(prefix) ? docs.adr.slice(prefix.length).split("/")[0] : undefined;
  const allowed = new Set<string>([...KINDS, ...(adrSegment ? [adrSegment] : [])]);
  const folders = new Map<string, Set<string>>();
  const looseFiles: string[] = [];
  for (const file of tracked(top, docs.root)) {
    const [first, ...rest] = file.slice(prefix.length).split("/");
    if (first === undefined) continue;
    if (rest.length === 0) looseFiles.push(first);
    else folders.set(first, (folders.get(first) ?? new Set()).add(rest.join("/")));
  }
  const offenders: string[] = [];
  for (const file of looseFiles) if (file !== ROOT_FILE) offenders.push(`${prefix}${file} is a loose file at the root of ${docs.root}/; move it into a kind by an ADR or remove it`);
  for (const [name, files] of folders) {
    if (name === TEMPLATE_DIR) {
      p.moves.push({ from: `${prefix}${name}`, to: `${prefix}tickets/${TEMPLATE_DIR}`, scaffold: false });
      p.templateMoved = true;
    } else if (allowed.has(name)) continue;
    else if (isTicket.test(name)) {
      if (files.has("INDEX.md")) {
        p.moves.push({ from: `${prefix}${name}`, to: `${prefix}tickets/${name}`, scaffold: false });
        p.tickets.push(name);
      } else offenders.push(`${prefix}${name}/ matches the ticket pattern but holds no INDEX.md; not moved`);
    } else offenders.push(`${prefix}${name}/ is neither one of the ten kinds nor a ticket; move it by an ADR or remove it, the tool never guesses where it goes`);
  }
  if (tracked(top, "findings").length > 0) {
    p.moves.push({ from: "findings", to: `${prefix}findings`, scaffold: false });
    p.findingsMoved = true;
  }
  for (const move of p.moves) {
    const dest = join(top, move.to);
    if (!exists(dest)) continue;
    if (isDir(dest) && !hasFiles(dest)) move.scaffold = true;
    else p.refusals.push({ id: "M3", reason: `${move.to} already exists with other content; ${move.from} is not moved onto it` });
  }
  if (exists(join(top, docs.root, "tickets")) && !isDir(join(top, docs.root, "tickets"))) p.refusals.push({ id: "M3", reason: `${prefix}tickets exists and is not a folder` });
  if (p.moves.length > 0) p.refusals.push(...offenders.map((reason) => ({ id: "M2", reason })));
  else p.strays.push(...offenders);
  return p;
}

/** The files to read: `*.md`, `*.yaml`, `*.yml` under the given roots, never in node_modules, .git or dist, never through a symlink. */
function scan(top: string, roots: readonly string[]): string[] {
  const out = new Set<string>();
  const walk = (dir: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isSymbolicLink() || SKIPPED.has(e.name)) continue;
      const full = join(dir, e.name);
      if (e.isDirectory()) {
        if (full === join(top, ".maestro", "state")) continue;
        walk(full);
      } else if (e.isFile() && MD_LIKE.test(e.name)) out.add(full);
    }
  };
  for (const root of roots) {
    if (!exists(root)) continue;
    const st = lstatSync(root);
    if (st.isSymbolicLink()) continue;
    if (st.isDirectory()) walk(root);
    else if (MD_LIKE.test(root)) out.add(root);
  }
  return [...out].sort();
}

interface Rewrite {
  /** Where the file is before the move and after it. */
  from: string;
  to: string;
  text: string;
  count: number;
}

interface Rewrites {
  files: Rewrite[];
  warnings: string[];
}

/** Computes every rewrite from the tree as it is now, touching nothing; `moves` say where each path will be. */
function computeRewrites(top: string, docs: DocsSettings, p: Plan, tickets: readonly string[], findingsAlready: boolean): Rewrites {
  const pairs = p.moves.map((m) => ({ from: join(top, m.from), to: join(top, m.to) }));
  const map = (path: string): string => {
    for (const pair of pairs) {
      if (path === pair.from) return pair.to;
      if (path.startsWith(pair.from + sep)) return pair.to + path.slice(pair.from.length);
    }
    return path;
  };
  const root = docs.root;
  const rules: { re: RegExp; to: string }[] = [];
  const start = "(?<![\\w.\\-/])";
  const end = "(?![\\w\\-]|\\.[\\w\\-])";
  for (const name of tickets) rules.push({ re: new RegExp(`${start}${escapeRe(root)}/${escapeRe(name)}${end}`, "g"), to: `${root}/tickets/${name}` });
  if (p.templateMoved) rules.push({ re: new RegExp(`${start}${escapeRe(root)}/${TEMPLATE_DIR}${end}`, "g"), to: `${root}/tickets/${TEMPLATE_DIR}` });
  if (p.findingsMoved) rules.push({ re: new RegExp(`${start}findings/`, "g"), to: `${root}/findings/` });
  else if (findingsAlready) rules.push({ re: new RegExp(`${start}findings/(?=(?:${FINDINGS_PARTS.join("|")})/)`, "g"), to: `${root}/findings/` });

  const roots = [join(top, root), join(top, "AGENTS.md"), join(top, "CLAUDE.md"), join(top, ".maestro")];
  if (p.findingsMoved) roots.push(join(top, "findings"));
  const adr = resolve(top, docs.adr);
  if (!adr.startsWith(join(top, root) + sep)) roots.push(adr);

  const result: Rewrites = { files: [], warnings: [] };
  for (const file of scan(top, roots)) {
    const original = readFileSync(file, "utf8");
    const target = map(file);
    const oldDir = dirname(file);
    const newDir = dirname(target);
    let count = 0;
    const relink = (text: string, offset: number, t: string): string | null => {
      if (t === "" || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(t) || /^[/#?]/.test(t) || t.includes("%")) return null;
      const cut = t.search(/[#?]/);
      const path = cut === -1 ? t : t.slice(0, cut);
      const tail = cut === -1 ? "" : t.slice(cut);
      const absOld = resolve(oldDir, path);
      const absNew = map(absOld);
      if (absNew === absOld && newDir === oldDir) return null;
      let next = relative(newDir, absNew).split(sep).join("/");
      if (next === "") next = ".";
      if (path.endsWith("/") && !next.endsWith("/")) next += "/";
      if (path.startsWith("./") && !next.startsWith(".")) next = `./${next}`;
      if (next === path) return null;
      if (!exists(absOld)) {
        const line = text.slice(0, offset).split("\n").length;
        result.warnings.push(`${rel(top, target)}:${line} link to ${t} does not resolve; left as it is`);
        return null;
      }
      count++;
      return next + tail;
    };
    let text = original.replace(/(\]\(\s*<?)([^)\s>]+)/g, (m, open: string, t: string, offset: number) => {
      const next = relink(original, offset, t);
      return next === null ? m : open + next;
    });
    const afterLinks = text;
    text = text.replace(/^(\s{0,3}\[[^\]]+\]:\s*<?)([^\s>]+)/gm, (m, open: string, t: string, offset: number) => {
      const next = relink(afterLinks, offset, t);
      return next === null ? m : open + next;
    });
    for (const rule of rules) {
      text = text.replace(rule.re, () => {
        count++;
        return rule.to;
      });
    }
    if (text !== original) result.files.push({ from: file, to: target, text, count });
  }
  return result;
}

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/** `maestro docs migrate [--dry-run]`: M1 clean tree, M2 old layout, M3 no collision, M4/M5 git mv, M6 rewrite, M7 init, M8 confirm. */
export function migrateDocs(cwd: string, dryRun: boolean): Outcome {
  const lines: string[] = [];
  const tag = dryRun ? "DRY " : "";
  const say = (kind: "OK" | "FAIL" | "WARN", id: string, what: string): void => {
    lines.push(`${tag}${kind} ${id} ${what}`);
  };
  const done = (exitCode: number): Outcome => ({ output: lines.join("\n"), exitCode });

  const topRun = git(cwd, "rev-parse", "--show-toplevel");
  if (topRun.status !== 0 || topRun.stdout === "") {
    say("FAIL", "M1", "not inside a git working tree; run maestro docs migrate from the project");
    return done(1);
  }
  const top = topRun.stdout;
  const status = git(top, "status", "--porcelain");
  if (status.status !== 0) {
    say("FAIL", "M1", `git status failed: ${status.stderr}`);
    return done(1);
  }
  if (status.stdout !== "") {
    say("FAIL", "M1", `the working tree is not clean (${status.stdout.split("\n")[0]}); commit or stash, then run \`maestro docs migrate --dry-run\``);
    return done(1);
  }
  say("OK", "M1", "the working tree is clean");

  const settings = readWorkflow(top).settings;
  const { docs } = settings;
  const p = plan(top, docs, settings.ticket.pattern);
  if (p.refusals.length > 0) {
    for (const r of p.refusals) say("FAIL", r.id, `${r.reason}; nothing was moved`);
    return done(1);
  }
  if (p.moves.length === 0) {
    say("OK", "M2", "already in the new layout");
    for (const stray of p.strays) say("WARN", "M2", stray);
  } else {
    const what = [
      ...(p.tickets.length > 0 ? [plural(p.tickets.length, "ticket folder", "ticket folders")] : []),
      ...(p.templateMoved ? [TEMPLATE_DIR] : []),
      ...(p.findingsMoved ? ["findings"] : []),
    ];
    say("OK", "M2", `old layout recognised: ${what.join(", ")}`);
    say("OK", "M3", "no destination holds other content");
  }

  const tickets = [...p.tickets];
  for (const file of tracked(top, `${docs.root}/tickets`)) {
    const name = file.slice(docs.root.length + "/tickets/".length).split("/")[0];
    if (name !== undefined && name !== TEMPLATE_DIR && !tickets.includes(name) && new RegExp(`^(?:${settings.ticket.pattern})$`).test(name)) tickets.push(name);
  }
  let rewrites: Rewrites;
  try {
    rewrites = computeRewrites(top, docs, p, tickets, exists(join(top, docs.root, "findings")));
  } catch (error) {
    say("FAIL", "M6", `could not read the files to rewrite: ${(error as Error).message}; nothing was moved`);
    return done(1);
  }

  const moved: string[] = [];
  for (const move of p.moves) {
    const id = move.from === "findings" ? "M5" : "M4";
    if (dryRun) {
      say("OK", id, `git mv ${move.from} ${move.to}${move.scaffold ? " (the empty folders at the destination are removed first)" : ""}`);
      continue;
    }
    try {
      if (move.scaffold) rmSync(join(top, move.to), { recursive: true });
      mkdirSync(dirname(join(top, move.to)), { recursive: true });
    } catch (error) {
      say("FAIL", id, `could not prepare ${move.to}: ${(error as Error).message}; moved so far: ${moved.length === 0 ? "nothing" : moved.join(", ")}`);
      return done(1);
    }
    const r = git(top, "mv", "--", move.from, move.to);
    if (r.status !== 0) {
      say("FAIL", id, `git mv ${move.from} ${move.to}: ${r.stderr}; moved so far: ${moved.length === 0 ? "nothing" : moved.join(", ")}; see git status, then run \`maestro docs migrate\` again or \`git restore --staged --worktree .\``);
      return done(1);
    }
    moved.push(`${move.from} -> ${move.to}`);
    say("OK", id, `git mv ${move.from} ${move.to}`);
  }

  const total = rewrites.files.reduce((sum, f) => sum + f.count, 0);
  if (rewrites.files.length === 0) {
    if (p.moves.length > 0) say("OK", "M6", "no path to rewrite");
  } else {
    const written: string[] = [];
    for (const file of rewrites.files) {
      const where = rel(top, file.to);
      if (!dryRun) {
        try {
          writeFileSync(join(top, where), file.text);
        } catch (error) {
          say("FAIL", "M6", `could not write ${where}: ${(error as Error).message}; moved: ${moved.join(", ") || "nothing"}; rewritten: ${written.join(", ") || "nothing"}`);
          return done(1);
        }
        written.push(where);
      }
      say("OK", "M6", `${dryRun ? "would rewrite" : "rewrote"} ${plural(file.count, "path", "paths")} in ${where}`);
    }
    say("OK", "M6", `${dryRun ? "would rewrite" : "rewrote"} ${plural(total, "path", "paths")} in ${plural(rewrites.files.length, "file", "files")}`);
  }
  for (const warning of rewrites.warnings) say("WARN", "M6", warning);

  if (p.moves.length > 0) {
    if (dryRun) say("OK", "M7", "docs init would create the kinds still missing");
    else {
      const init = createLayout(top, docs);
      lines.push(...init.output.split("\n").map((l) => l.replace(/^(OK|FAIL|WARN) D(\d)/, "$1 M7/D$2")));
      if (init.exitCode !== 0) return done(1);
    }
    const loose = dryRun ? [] : readdirSync(join(top, docs.root), { withFileTypes: true }).filter((e) => e.isDirectory() && !new Set<string>([...KINDS, basename(docs.adr)]).has(e.name));
    if (loose.length > 0) {
      say("FAIL", "M8", `still loose at the root of ${docs.root}/: ${loose.map((e) => e.name).join(", ")}`);
      return done(1);
    }
    say("OK", "M8", dryRun ? "dry run: nothing was written or moved; nothing loose would remain at the root" : "confirmed: nothing loose at the root");
  }
  return done(0);
}
