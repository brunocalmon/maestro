import { accessSync, constants, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { readWorkflow } from "../config/workflow.js";
import { cleanEnv, git, type Outcome } from "../task/shell.js";
import { createLayout, skeletonContents, skeletonFiles } from "./init.js";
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
  /** Links left alone because of a percent escape or another scheme. */
  skipped: number;
  /** Files an earlier run left changed whose content is not what this migration writes (a resume must refuse them). */
  unexplained: string[];
}

/** A move of an earlier, interrupted run: staged in the index already, both paths absolute. */
interface Done {
  from: string;
  to: string;
}

/** Computes every rewrite from the tree as it is now, touching nothing; `moves` say where each path will be, `done` where an earlier run already put some. */
function computeRewrites(top: string, docs: DocsSettings, p: Plan, tickets: readonly string[], findingsAlready: boolean, done: readonly Done[], dirty: ReadonlyMap<string, string>): Rewrites {
  const planned = p.moves.map((m) => ({ from: join(top, m.from), to: join(top, m.to) }));
  const apply = (pairs: readonly Done[], path: string, back = false): string => {
    for (const pair of pairs) {
      const [from, to] = back ? [pair.to, pair.from] : [pair.from, pair.to];
      if (path === from) return to;
      if (path.startsWith(from + sep)) return to + path.slice(from.length);
    }
    return path;
  };
  /** Where a path was before any run, where it is now, and where it will be. */
  const original = (path: string): string => apply(done, path, true);
  const current = (path: string): string => apply(done, path);
  const target = (path: string): string => apply(planned, current(path));
  const root = docs.root;
  const rules: { re: RegExp; to: string }[] = [];
  const start = "(?<![\\w.\\-/])";
  const end = "(?![\\w\\-]|\\.[\\w\\-])";
  const templateMoved = p.templateMoved || done.some((d) => d.to === join(top, root, "tickets", TEMPLATE_DIR));
  const findingsMoved = p.findingsMoved || done.some((d) => d.to === join(top, root, "findings"));
  for (const name of tickets) rules.push({ re: new RegExp(`${start}${escapeRe(root)}/${escapeRe(name)}${end}`, "g"), to: `${root}/tickets/${name}` });
  if (templateMoved) rules.push({ re: new RegExp(`${start}${escapeRe(root)}/${TEMPLATE_DIR}${end}`, "g"), to: `${root}/tickets/${TEMPLATE_DIR}` });
  if (findingsMoved) rules.push({ re: new RegExp(`${start}findings/`, "g"), to: `${root}/findings/` });
  else if (findingsAlready) rules.push({ re: new RegExp(`${start}findings/(?=(?:${FINDINGS_PARTS.join("|")})/)`, "g"), to: `${root}/findings/` });

  const roots = [join(top, root), join(top, "AGENTS.md"), join(top, "CLAUDE.md"), join(top, "README.md"), join(top, ".maestro")];
  if (p.findingsMoved) roots.push(join(top, "findings"));
  const adr = resolve(top, docs.adr);
  if (!adr.startsWith(join(top, root) + sep)) roots.push(adr);

  const result: Rewrites = { files: [], warnings: [], skipped: 0, unexplained: [] };
  const visited = new Set<string>();
  /** Rewrites one text as the file at `file` would be rewritten; only the real pass (`collect`) reports warnings and counts links it skipped. */
  const rewriteOne = (file: string, text: string, collect: boolean): { out: string; count: number } => {
    const was = original(file);
    const to = target(file);
    const oldDir = dirname(was);
    const newDir = dirname(to);
    let count = 0;
    /** A span of the text already decided by the link pass: the text rules never touch it. */
    interface Span {
      from: number;
      to: number;
      text: string;
      rule: boolean;
    }
    const spans: Span[] = [];
    const unresolved: { from: number; to: number; message: string }[] = [];
    const overlaps = (from: number, end: number): boolean => spans.some((s) => from < s.to && end > s.from);
    const relink = (offset: number, t: string): void => {
      if (t === "" || /^[/#?]/.test(t)) return;
      if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(t) || t.includes("%")) {
        if (collect) result.skipped++;
        return;
      }
      const cut = t.search(/[#?]/);
      const path = cut === -1 ? t : t.slice(0, cut);
      const tail = cut === -1 ? "" : t.slice(cut);
      const absOld = resolve(oldDir, path);
      if (!exists(current(absOld))) {
        const line = text.slice(0, offset).split("\n").length;
        unresolved.push({ from: offset, to: offset + t.length, message: `${rel(top, to)}:${line} link to ${t} does not resolve` });
        return;
      }
      const absNew = apply(planned, current(absOld));
      if (absNew === absOld && newDir === oldDir) {
        spans.push({ from: offset, to: offset + t.length, text: t, rule: false });
        return;
      }
      let next = relative(newDir, absNew).split(sep).join("/");
      if (next === "") next = ".";
      if (path.endsWith("/") && !next.endsWith("/")) next += "/";
      if (path.startsWith("./") && !next.startsWith(".")) next = `./${next}`;
      // a link that resolves is decided here, changed or not: no text rule reads it again
      spans.push({ from: offset, to: offset + t.length, text: next + tail, rule: false });
      if (next !== path) count++;
    };
    for (const m of text.matchAll(/(\]\(\s*<?)([^)\s>]+)/g)) relink(m.index + m[1]!.length, m[2]!);
    for (const m of text.matchAll(/^(\s{0,3}\[[^\]]+\]:\s*<?)([^\s>]+)/gm)) relink(m.index + m[1]!.length, m[2]!);
    for (const rule of rules) {
      for (const m of text.matchAll(rule.re)) {
        if (overlaps(m.index, m.index + m[0].length)) continue;
        spans.push({ from: m.index, to: m.index + m[0].length, text: rule.to, rule: true });
        count++;
      }
    }
    if (collect)
      for (const u of unresolved) {
        const hit = spans.some((s) => s.rule && u.from < s.to && u.to > s.from);
        result.warnings.push(`${u.message}; ${hit ? "the path in it matches a cited path and was rewritten as text, check it" : "left as it is"}`);
      }
    spans.sort((x, y) => x.from - y.from);
    let out = "";
    let at = 0;
    for (const span of spans) {
      out += text.slice(at, span.from) + span.text;
      at = span.to;
    }
    out += text.slice(at);
    return { out, count };
  };
  for (const file of scan(top, roots)) {
    visited.add(file);
    const text = readFileSync(file, "utf8");
    const { out, count } = rewriteOne(file, text, true);
    if (out !== text) result.files.push({ from: file, to: target(file), text: out, count });
  }
  // a file an earlier run left changed must hold what this migration would write from its committed text
  for (const [file, headPath] of dirty) {
    const head = committed(top, headPath);
    const working = readFileSync(file, "utf8");
    if (head !== null && (working === head || (visited.has(file) && rewriteOne(file, head, false).out === working))) continue;
    result.unexplained.push(rel(top, file));
  }
  return result;
}

/** The exact text of `path` in HEAD, or null when it has none. */
function committed(top: string, path: string): string | null {
  try {
    return execFileSync("git", ["show", `HEAD:${path}`], { cwd: top, encoding: "utf8", env: cleanEnv(), stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return null;
  }
}

/** One path the working tree changed: the letter in the index (`?` for an untracked file) and the letter in the working tree. */
interface Change {
  path: string;
  staged: string;
  unstaged: string;
}

/** Every change of the tree, by path; a string is the reason git could not say. */
function changesOf(top: string): Change[] | string {
  const byPath = new Map<string, Change>();
  const entry = (path: string): Change => byPath.get(path) ?? byPath.set(path, { path, staged: "", unstaged: "" }).get(path)!;
  const q = ["-c", "core.quotepath=off"];
  for (const [args, key] of [[["diff", "--cached", "--name-status", "--no-renames"], "staged"], [["diff", "--name-status", "--no-renames"], "unstaged"]] as const) {
    const r = git(top, ...q, ...args);
    if (r.status !== 0) return r.stderr;
    for (const line of r.stdout === "" ? [] : r.stdout.split("\n")) {
      const [letter, ...path] = line.split("\t");
      entry(path.join("\t"))[key] = letter!;
    }
  }
  const others = git(top, ...q, "ls-files", "--others", "--exclude-standard");
  if (others.status !== 0) return others.stderr;
  for (const path of others.stdout === "" ? [] : others.stdout.split("\n")) entry(path).staged = "?";
  return [...byPath.values()];
}

const describe = (c: Change): string => (c.staged === "?" ? `?? ${c.path}` : `${c.staged || " "}${c.unstaged || " "} ${c.path}`);

interface Earlier {
  /** The moves an earlier run already made. */
  done: Done[];
  /** Files left changed, by absolute path, to the path of their committed text: their content is checked by the rewrite. */
  dirty: Map<string, string>;
}

/**
 * Tells whether every change of the tree belongs to an earlier, interrupted run of this migration: the moves (a staged deletion
 * with its staged add at the planned path), files rewritten, and the files `docs init` creates. Returns what the run already did,
 * or the reason (naming the path) why the tree is not that.
 */
function earlierRun(top: string, docs: DocsSettings, pattern: string, list: readonly Change[]): Earlier | string {
  const isTicket = new RegExp(`^(?:${pattern})$`);
  const rootPrefix = `${docs.root}/`;
  const byPath = new Map(list.map((c) => [c.path, c]));
  const skeleton = skeletonContents(docs);
  /** True when the working tree holds, at this skeleton path, exactly what `docs init` writes. */
  const asInit = (path: string): boolean => {
    try {
      return readFileSync(join(top, path)).equals(skeleton.get(path)!);
    } catch {
      return false;
    }
  };
  const EDITED_SKELETON = "a skeleton file whose content is not what docs init writes";
  const movable = (name: string): boolean => name === TEMPLATE_DIR || isTicket.test(name);
  /** The path an old-layout path moves to, or null when it does not move. */
  const newOf = (path: string): string | null => {
    if (path === "findings" || path.startsWith("findings/")) return `${rootPrefix}${path}`;
    if (!path.startsWith(rootPrefix)) return null;
    const [first, ...rest] = path.slice(rootPrefix.length).split("/");
    return rest.length > 0 && movable(first!) ? `${rootPrefix}tickets/${first}/${rest.join("/")}` : null;
  };
  const oldOf = (path: string): string | null => {
    if (path.startsWith(`${rootPrefix}findings/`)) return path.slice(rootPrefix.length);
    if (!path.startsWith(`${rootPrefix}tickets/`)) return null;
    const [first, ...rest] = path.slice(`${rootPrefix}tickets/`.length).split("/");
    return rest.length > 0 && movable(first!) ? `${rootPrefix}${first}/${rest.join("/")}` : null;
  };
  const sameBlob = (path: string, headPath: string): boolean => git(top, "rev-parse", `:${path}`).stdout === git(top, "rev-parse", `HEAD:${headPath}`).stdout;
  // modes are not compared (ADR 0028): a mode-only difference between index and working tree edits nothing
  const sameContent = (path: string): boolean => git(top, "rev-parse", `:${path}`).stdout === git(top, "hash-object", "--", path).stdout;
  // the run stages what it writes: where the content of index and working tree differs, the index still holds the committed text
  const STAGED_EDIT = "a staged change the migration does not make";
  const done = new Map<string, Done>();
  const dirty = new Map<string, string>();
  for (const c of list) {
    const why = (reason: string): string => `${describe(c)}: ${reason}`;
    if (c.staged === "?") {
      if (!skeleton.has(c.path)) return why("an untracked file the migration does not create");
      if (!asInit(c.path)) return why(EDITED_SKELETON);
      continue;
    }
    if (c.unstaged !== "" && c.unstaged !== "M") return why("changed in the working tree in a way the migration does not make");
    if (c.staged === "D") {
      const to = newOf(c.path);
      if (to === null || byPath.get(to)?.staged !== "A") return why("a staged deletion that is not a move of the plan");
      continue;
    }
    if (c.staged === "A") {
      const from = oldOf(c.path);
      if (from !== null && byPath.get(from)?.staged === "D") {
        const name = from.slice(rootPrefix.length).split("/")[0]!;
        const folder = from.startsWith("findings/") ? "findings" : `${rootPrefix}${name}`;
        const source = join(top, folder);
        const dest = join(top, from.startsWith("findings/") ? `${rootPrefix}findings` : `${rootPrefix}tickets/${name}`);
        if (!exists(source) && exists(dest)) done.set(folder, { from: source, to: dest });
        if (MD_LIKE.test(c.path)) {
          if (c.unstaged !== "" && !sameContent(c.path) && !sameBlob(c.path, from)) return why(STAGED_EDIT);
          dirty.set(join(top, c.path), from);
        }
        // any other file is never rewritten: the index and the working tree both hold what HEAD holds
        else if (c.unstaged !== "" || !sameBlob(c.path, from)) return why("a moved file whose content was changed");
      } else if (!skeleton.has(c.path)) return why("a staged add the plan does not list");
      // `init` stages what it writes: a difference between index and working tree is someone else's edit
      else if (c.unstaged !== "" || !asInit(c.path)) return why(EDITED_SKELETON);
      continue;
    }
    if (c.staged === "" || c.staged === "M") {
      if (!MD_LIKE.test(c.path)) return why("a changed file the migration does not write");
      if (c.unstaged !== "" && !sameContent(c.path) && !sameBlob(c.path, c.path)) return why(STAGED_EDIT);
      dirty.set(join(top, c.path), c.path);
      continue;
    }
    return why("a change the migration does not make");
  }
  return done.size === 0 ? `${describe(list[0]!)}: no move of the plan was made` : { done: [...done.values()], dirty };
}

/** Stages exactly these paths, so an interruption leaves one consistent staged set (a path git ignores is left alone). */
function stage(top: string, paths: readonly string[]): void {
  if (paths.length > 0) git(top, "add", "--", ...paths);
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
  const list = changesOf(top);
  if (typeof list === "string") {
    say("FAIL", "M1", `git status failed: ${list}`);
    return done(1);
  }
  const settings = readWorkflow(top).settings;
  const { docs } = settings;
  let resumed: Done[] = [];
  let dirty = new Map<string, string>();
  if (list.length > 0) {
    const earlier = earlierRun(top, docs, settings.ticket.pattern, list);
    if (typeof earlier === "string") {
      say("FAIL", "M1", `the working tree is not clean (${earlier}); commit or stash, then run \`maestro docs migrate --dry-run\``);
      return done(1);
    }
    resumed = earlier.done;
    dirty = earlier.dirty;
    say("OK", "M1", `resuming: every change in the working tree belongs to an earlier run of this migration (${plural(list.length, "path", "paths")}); finishing it`);
  } else say("OK", "M1", "the working tree is clean");

  const p = plan(top, docs, settings.ticket.pattern);
  if (p.refusals.length > 0) {
    for (const r of p.refusals) say("FAIL", r.id, `${r.reason}; nothing was moved`);
    return done(1);
  }
  if (p.moves.length === 0 && resumed.length > 0) {
    say("OK", "M2", "old layout recognised: every move was done by an earlier run");
  } else if (p.moves.length === 0) {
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
  // a run that moves nothing and resumes nothing rewrites nothing: prose that names an old path on purpose is left alone
  const migrating = p.moves.length > 0 || resumed.length > 0;
  let rewrites: Rewrites = { files: [], warnings: [], skipped: 0, unexplained: [] };
  if (migrating) {
    try {
      rewrites = computeRewrites(top, docs, p, tickets, exists(join(top, docs.root, "findings")), resumed, dirty);
    } catch (error) {
      say("FAIL", "M6", `could not read the files to rewrite: ${(error as Error).message}; nothing was moved`);
      return done(1);
    }
  }
  if (rewrites.unexplained.length > 0) {
    say("FAIL", "M1", `the working tree is not clean (${rewrites.unexplained[0]} is changed and its content is not what this migration writes); commit or stash, then run \`maestro docs migrate --dry-run\``);
    return done(1);
  }
  if (migrating) {
    const blocked = [docs.root, ...rewrites.files.map((f) => rel(top, f.from))].find((path) => {
      try {
        accessSync(join(top, path), constants.W_OK);
        return false;
      } catch {
        return true;
      }
    });
    if (blocked !== undefined) {
      say("FAIL", blocked === docs.root ? "M4" : "M6", `${blocked}${blocked === docs.root ? "/" : ""} is not writable; nothing was changed; fix the permission, then run \`maestro docs migrate\` again`);
      return done(1);
    }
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
  // A resumed run accepts files the earlier run already rewrote but did not stage.
  if (!dryRun) stage(top, [...dirty.keys()].map((f) => rel(top, f)));
  if (rewrites.files.length === 0) {
    if (p.moves.length > 0 || resumed.length > 0) say("OK", "M6", "no path to rewrite");
  } else {
    const written: string[] = [];
    for (const file of rewrites.files) {
      const where = rel(top, file.to);
      if (!dryRun) {
        try {
          writeFileSync(join(top, where), file.text);
        } catch (error) {
          stage(top, written);
          say("FAIL", "M6", `could not write ${where}: ${(error as Error).message}; moved: ${moved.join(", ") || "nothing"}; rewritten: ${written.join(", ") || "nothing"}; the tree holds one staged set, run \`maestro docs migrate\` again after fixing the permission`);
          return done(1);
        }
        written.push(where);
      }
      say("OK", "M6", `${dryRun ? "would rewrite" : "rewrote"} ${plural(file.count, "path", "paths")} in ${where}`);
    }
    stage(top, written);
    say("OK", "M6", `${dryRun ? "would rewrite" : "rewrote"} ${plural(total, "path", "paths")} in ${plural(rewrites.files.length, "file", "files")}`);
  }
  for (const warning of rewrites.warnings) say("WARN", "M6", warning);
  if (rewrites.skipped > 0) say("WARN", "M6", `${plural(rewrites.skipped, "link was", "links were")} not examined (a percent escape or a scheme such as https:); review them by hand`);

  if (p.moves.length > 0 || resumed.length > 0) {
    if (dryRun) say("OK", "M7", "docs init would create the kinds still missing");
    else {
      const files = skeletonFiles(docs);
      const known = new Set(git(top, "-c", "core.quotepath=off", "ls-files", "--", ...files).stdout.split("\n"));
      const init = createLayout(top, docs);
      stage(top, files.filter((f) => !known.has(f) && exists(join(top, f))));
      lines.push(...init.output.split("\n").map((l) => l.replace(/^(OK|FAIL|WARN) D(\d)/, "$1 M7/D$2")));
      if (init.exitCode !== 0) return done(1);
    }
    const leaving = new Set(p.moves.map((m) => m.from));
    const loose = readdirSync(join(top, docs.root), { withFileTypes: true }).filter((e) => e.isDirectory() && !leaving.has(`${docs.root}/${e.name}`) && !new Set<string>([...KINDS, basename(docs.adr)]).has(e.name));
    if (loose.length > 0) {
      say("FAIL", "M8", `${dryRun ? "would still be" : "still"} loose at the root of ${docs.root}/: ${loose.map((e) => e.name).join(", ")}`);
      return done(1);
    }
    say("OK", "M8", dryRun ? "dry run: nothing was written or moved; nothing loose would remain at the root" : "confirmed: nothing loose at the root");
  }
  return done(0);
}
