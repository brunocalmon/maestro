/**
 * The checks of `ticket check` over the wiki of a ticket and the repository (ADR 0031): the pages (C1), the status
 * (C2) and links (C3) of `INDEX.md`, the ADR index (C4), the fields of the findings (C5), the append-only logbook (C7),
 * the test lint (C8), the scope of the branch (C9) and the pages `INDEX.md` lists (C10). Reads only.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { readWorkflow } from "../config/workflow.js";
import { CONFIG_PATH } from "../config/write.js";
import { kindFolder, ROOT_FILE, templateFolder, ticketFolder } from "../docs/layout.js";
import { cellsOf, isFilled, markdownLines, repositoryAt, sections, ticketOf } from "../guards/ticket-state.js";
import { cleanEnv, fail, ok, warn, type Step } from "../task/shell.js";
import { readText, ticketDir, type Context } from "./context.js";
import { frontMatter } from "./files.js";
import { matcher } from "./glob.js";
import { ADR_EXAMPLE } from "./init.js";
import { cutOff } from "./record-checks.js";

const TICKET_STATUSES = ["DRAFT", "ANALYSIS", "APPROVED", "IMPLEMENTING", "VERIFYING", "DONE", "BLOCKED"];
const ADR_STATUSES = ["PROPOSED", "ACCEPTED", "SUPERSEDED", "REJECTED"];
/** How many names a WARN line lists before it only counts them. */
const SHOWN = 5;

export const notChecked = (id: string, why: string): Step => warn(id, `not checked: ${why}`);

/** A CRLF file is read like an LF one. */
export const lf = (text: string): string => text.replace(/\r\n/g, "\n");

/** A front matter value without its YAML quotes. */
export const unquoted = (value: string | undefined): string | undefined => value?.replace(/^(["'])(.*)\1$/, "$2");

export const isFile = (path: string): boolean => existsSync(path) && statSync(path).isFile();

/** The `*.md` files directly in `<top>/<folder>`, the README aside, with their text and front matter (empty when there is none). */
export function documentsOf(top: string, folder: string): { path: string; text: string; front: Record<string, string> }[] {
  let names: string[];
  try {
    names = readdirSync(join(top, folder)).filter((n) => n.endsWith(".md") && n !== ROOT_FILE).sort();
  } catch {
    return [];
  }
  return names.flatMap((name) => {
    const raw = readText(join(top, folder, name));
    if (raw === null) return [];
    const text = lf(raw);
    const front = frontMatter(text);
    return [{ path: `${folder}/${name}`, text, front: typeof front === "string" ? {} : front }];
  });
}

/** Every file below `folder`, as `/`-separated names relative to it, sorted; hidden names are left out. */
function filesBelow(folder: string, prefix = ""): string[] {
  return readdirSync(join(folder, prefix), { withFileTypes: true })
    .filter((e) => !e.name.startsWith("."))
    .flatMap((e) => (e.isDirectory() ? filesBelow(folder, `${prefix}${e.name}/`) : [`${prefix}${e.name}`]))
    .sort();
}

/** C1: every page `ticket init` creates, from the template it copies, is in the ticket. */
function checkPages(ctx: Context, dir: string): Step {
  const template = templateFolder(ctx.docsRoot);
  let pages: string[];
  try {
    pages = filesBelow(join(ctx.top, template)).filter((p) => p !== ADR_EXAMPLE);
  } catch {
    return notChecked("C1", `the template ${template}/ cannot be listed; run maestro setup`);
  }
  const wanted = [...new Set([...pages, "adr/000-index.md", "PROGRESS.yaml", "NEXT-SESSION.md"])];
  const missing = wanted.filter((p) => !isFile(join(dir, p))).sort();
  return missing.length === 0
    ? ok("C1", "every page that ticket init creates is present")
    : fail("C1", `missing pages: ${missing.join(", ")}; copy them from ${template}/`);
}

/** C2: the front matter of INDEX.md is valid and its status is one of the states of a ticket. */
function checkStatus(index: string): Step {
  const front = frontMatter(lf(index));
  if (typeof front === "string") return fail("C2", `INDEX.md: ${front}`);
  const status = unquoted(front.status);
  const expected = `expected one of ${TICKET_STATUSES.join(", ")}`;
  if (status === undefined) return fail("C2", `INDEX.md front matter has no status line; ${expected}`);
  return TICKET_STATUSES.includes(status) ? ok("C2", `INDEX.md: status ${status}`) : fail("C2", `INDEX.md: status is ${status}, ${expected}`);
}

const LIST_ITEM = /^ {0,3}(?:[-*+]|\d+[.)])\s/;
/** A line that starts a block of its own: a code span does not run into it. */
const BLOCK_START = /^\s*(?:#{1,6}(?:\s|$)|>|\||[-*+]\s|\d+[.)]\s|\[[^\]]+\]:|\(fenced\)$)/;

/**
 * The lines with those of indented code blocks emptied. Under a list item an indented line is the item's text, and it
 * is kept.
 */
function withoutIndentedCode(lines: readonly string[]): string[] {
  let blank = true;
  let code = false;
  let list = false;
  return lines.map((line) => {
    if (line.trim() === "") {
      blank = true;
      return line;
    }
    const indented = /^(?: {4}| {0,3}\t)/.test(line);
    code = indented && !list && (code || blank);
    if (!indented) list = LIST_ITEM.test(line) || (list && !blank);
    blank = false;
    return code ? "" : line;
  });
}

/** The lines a reader sees, without code blocks and code spans, one or several lines long: a link written there is not a link. */
function proseLines(text: string): string[] {
  const blocks: string[][] = [];
  let open = false;
  for (const line of withoutIndentedCode(markdownLines(text))) {
    if (!open || line.trim() === "" || BLOCK_START.test(line)) blocks.push([line]);
    else blocks.at(-1)!.push(line);
    // A blank line and a table row end their block.
    open = line.trim() !== "" && !line.trimStart().startsWith("|");
  }
  // A span is closed by as many backticks as opened it; its line breaks stay, so every line keeps its own start.
  const span = /(?<!`)(`+)(?!`)[\s\S]*?(?<!`)\1(?!`)/g;
  return blocks.flatMap((block) => block.join("\n").replace(span, (code) => code.replace(/[^\n]/g, "")).split("\n"));
}

/** The targets of the inline links, images and reference definitions of one line. */
function targetsOf(line: string): string[] {
  const found = [
    ...line.matchAll(/\]\(\s*(?:<([^<>]*)>|((?:[^()\s]|\([^()\s]*\))+))/g),
    ...line.matchAll(/^ {0,3}\[(?!\^)[^\]]+\]:\s*(?:<([^<>]*)>|(\S+))/g),
  ];
  return found.map((m) => (m[1] ?? m[2])!);
}

/** The file a relative link names, from `folder` or, with a leading `/`, from the repository root; `null` for a URL or an anchor. */
function linkedPath(top: string, folder: string, target: string): string | null {
  if (/^([a-z][a-z0-9+.-]+:|\/\/)/i.test(target)) return null;
  let path = target.replace(/[#?].*$/, "");
  if (path === "") return null;
  try {
    path = decodeURIComponent(path);
  } catch {
    // Not percent-encoded: the text is the name.
  }
  return path.startsWith("/") ? join(top, path) : resolve(folder, path);
}

/** C3: every relative link of INDEX.md resolves. */
function checkLinks(top: string, dir: string, index: string): Step {
  const broken = proseLines(index)
    .flatMap(targetsOf)
    .filter((target) => {
      const path = linkedPath(top, dir, target);
      return path !== null && !existsSync(path);
    });
  return broken.length === 0 ? ok("C3", "every relative link of INDEX.md resolves") : fail("C3", `INDEX.md: links that do not resolve: ${[...new Set(broken)].join(", ")}`);
}

/**
 * C4: each row of the tables with a `Status` column of the ticket's `adr/000-index.md` links a file of the ADR folder and
 * has a valid status, and each ADR of the ticket has a row: one whose front matter names the ticket, or, on the ticket's
 * branch, one the branch added whose front matter names none (the ADR template has no front matter).
 */
function checkAdrIndex(ctx: Context, dir: string, id: string, base: string): Step {
  const raw = readText(join(dir, "adr", "000-index.md"));
  if (raw === null) return notChecked("C4", "adr/000-index.md is not a readable file");
  const folder = kindFolder(readWorkflow(ctx.top).settings.docs, "adr");
  const lines = markdownLines(raw);
  const definitions = new Map(lines.flatMap((l) => [...l.matchAll(/^ {0,3}\[([^\]]+)\]:\s*<?([^\s>]+)/g)].map((m) => [m[1]!.toLowerCase(), m[2]!] as const)));
  const listed = new Set<string>();
  const problems: string[] = [];
  let status: number | null = null;
  lines.forEach((line, at) => {
    if (!line.trimStart().startsWith("|")) {
      status = null;
      return;
    }
    const cells = cellsOf(line);
    if (status === null) {
      status = cells.findIndex((c) => c.replace(/[*`]/g, "").trim().toLowerCase() === "status");
      return;
    }
    if (status < 0 || cells.every((c) => /^:?-*:?$/.test(c))) return;
    const where = `adr/000-index.md:${at + 1}`;
    const reference = [...line.matchAll(/\[([^\]]+)\]\[([^\]]*)\]/g)].map((m) => definitions.get((m[2] || m[1]!).toLowerCase()));
    const target = targetsOf(line)[0] ?? reference.find((t) => t !== undefined);
    const path = target === undefined ? null : linkedPath(ctx.top, join(dir, "adr"), target);
    if (target === undefined) problems.push(`${where} has no link`);
    else if (path === null || dirname(path) !== join(ctx.top, folder) || path.endsWith(`${sep}${ROOT_FILE}`) || !isFile(path)) {
      problems.push(`${where} (${target}) does not resolve to a file in ${folder}/`);
    } else listed.add(path);
    const value = (cells[status] ?? "").replace(/[*`]/g, "").trim();
    if (!ADR_STATUSES.includes(value)) problems.push(`${where} has status "${value}", expected ${ADR_STATUSES.slice(0, -1).join(", ")} or ${ADR_STATUSES.at(-1)}`);
  });
  const onBranch = ticketOf(repositoryAt(ctx.top)?.branch ?? "", readWorkflow(ctx.top).settings) === id;
  const added = onBranch ? addedOnBranch(ctx.top, base, folder) : new Set<string>();
  for (const adr of documentsOf(ctx.top, folder)) {
    const named = unquoted(adr.front.ticket);
    const mine = named === id || (!isFilled(named ?? "") && added !== null && added.has(adr.path));
    if (mine && !listed.has(join(ctx.top, adr.path))) problems.push(`${adr.path} has no row`);
  }
  if (problems.length > 0) return fail("C4", `ADR index: ${problems.join("; ")}`);
  if (added === null) return notChecked("C4", `cannot compare with the default branch ${base}: only ADRs with \`ticket: ${id}\` were looked for`);
  return ok("C4", "adr/000-index.md lists the ADRs of the ticket");
}

/** The fields of the finding contract, each with the labels that name it. */
const FINDING_FIELDS: readonly [string, RegExp][] = [
  ["type", /^type$/],
  ["evidence", /^evidence$/],
  ["new ticket", /^(needs a new ticket|new ticket needed|new ticket)$/],
  ["before or after the merge", /^(order relative to the merge|before\/after (the )?merge)$/],
];

/** A label and its value: a `| Label | value |` row, or `**Label:** value`, with or without a list marker. */
function fieldOf(line: string): { label: string; value: string } | null {
  const bare = (label: string): string => label.replace(/[*`]/g, "").replace(/[\s:?]+$/, "").trim().toLowerCase();
  if (line.trimStart().startsWith("|")) {
    const [label, ...value] = cellsOf(line);
    return { label: bare(label ?? ""), value: value.join(" ") };
  }
  const bold = /^\s*(?:[-*+]\s+)?\*\*(.+?)\*\*\s*:?(.*)$/.exec(line);
  return bold === null ? null : { label: bare(bold[1]!), value: bold[2]!.trim() };
}

/** The fields a finding block lacks. A field with no value on its line takes the next line that is not another field. */
function lacking(lines: readonly string[]): string[] {
  const filled = new Set<string>();
  lines.forEach((line, at) => {
    const field = fieldOf(line);
    if (field === null) return;
    const name = FINDING_FIELDS.find(([, label]) => label.test(field.label))?.[0];
    if (name === undefined) return;
    let value = field.value;
    if (value === "" && !line.trimStart().startsWith("|")) {
      const next = lines.slice(at + 1).find((l) => l.trim() !== "");
      if (next !== undefined && fieldOf(next) === null) value = next;
    }
    if (isFilled(value)) filled.add(name);
  });
  return FINDING_FIELDS.map(([name]) => name).filter((name) => !filled.has(name));
}

/** A heading titled like the contract's `F-<NN> — <title>`. */
const FINDING_ID = /^[*`]*F-?\d+\b/i;

/**
 * C5: each `###` block of FINDINGS.md, and each `##` block titled `F-<NN>`, is a finding and has the fields of the
 * contract. The `###` headings of a `##` finding are its parts, unless titled `F-<NN>` themselves.
 */
function checkFindings(dir: string): Step[] {
  const raw = readText(join(dir, "FINDINGS.md"));
  if (raw === null) return [notChecked("C5", "FINDINGS.md is not a readable file")];
  const findings: { title: string; lines: string[] }[] = [];
  let open: string[] | null = null;
  let level = 0;
  for (const line of markdownLines(raw)) {
    const heading = /^ {0,3}(#{1,3})(?:\s+(.*))?$/.exec(line);
    const title = heading?.[2] ?? "";
    const depth = heading?.[1]!.length ?? 0;
    const id = FINDING_ID.test(title);
    if (heading === null || (depth === 3 && level === 2 && !id)) open?.push(line);
    else if (depth === 3 || (depth === 2 && id)) {
      level = depth;
      findings.push({ title, lines: (open = []) });
    } else {
      level = 0;
      open = null;
    }
  }
  const bad = findings.flatMap(({ title, lines }) => {
    const missing = lacking(lines);
    return missing.length === 0 ? [] : [`${title} (lacks ${missing.join(", ")})`];
  });
  if (bad.length === 0) return [ok("C5", `${findings.length} finding(s) in FINDINGS.md have the fields of the contract`)];
  const message = `${bad.length} finding(s) without a field of the contract: ${bad.join(", ")}`;
  return [cutOff(dir).from === null ? fail("C5", message) : warn("C5", `${message}; findings carry no delegation number, so checks_from makes this a warning`)];
}

/** git with its output as written, `null` when it fails. */
function gitOutput(top: string, ...args: string[]): string | null {
  const r = spawnSync("git", args, { cwd: top, encoding: "utf8", env: cleanEnv(), maxBuffer: 256 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
}

const names = (listing: string): string[] => listing.split("\0").filter((n) => n !== "");

/** C7: LOGBOOK.md starts with every line it has in HEAD, unchanged. A line ending is not part of the line. */
function checkAppendOnly(top: string, dir: string): Step {
  const file = join(dir, "LOGBOOK.md");
  const committed = gitOutput(top, "show", `HEAD:${relative(top, file).split(sep).join("/")}`);
  if (committed === null) return ok("C7", "LOGBOOK.md is not in HEAD yet; there is nothing to keep");
  const now = readText(file);
  if (now === null) return fail("C7", "LOGBOOK.md is in HEAD and is not a readable file; restore it with git");
  const linesOf = (text: string): string[] => lf(text).replace(/\n$/, "").split("\n");
  const current = linesOf(now);
  const at = committed === "" ? -1 : linesOf(committed).findIndex((line, i) => current[i] !== line);
  return at < 0
    ? ok("C7", "LOGBOOK.md only appends to what HEAD has")
    : fail("C7", `LOGBOOK.md:${at + 1} differs from HEAD: the logbook is append-only; restore the committed lines and write after them`);
}

/** C8: no file of `workflow.test_lint.paths` has one of its forbidden patterns. */
function checkTestLint(top: string): Step[] {
  const { settings, problems } = readWorkflow(top);
  const steps = problems
    .filter((p) => p.path.startsWith("workflow.test_lint."))
    .map((p) => warn("C8", `${CONFIG_PATH}: ${p.path} ${p.reason}: using the default`));
  const listing = gitOutput(top, "ls-files", "-z", "--cached", "--others", "--exclude-standard");
  if (listing === null) return [...steps, notChecked("C8", "git cannot list the files")];
  const paths = settings.test_lint.paths.map(matcher);
  const patterns = settings.test_lint.forbidden_patterns.map((source) => ({ source, re: new RegExp(source) }));
  const found: string[] = [];
  const unread: string[] = [];
  for (const path of [...new Set(names(listing))].sort()) {
    const file = join(top, path);
    if (!paths.some((matches) => matches(path)) || !isFile(file)) continue;
    const text = readText(file);
    if (text === null) {
      unread.push(path);
      continue;
    }
    const lines = text.split("\n");
    for (const { source, re } of patterns) {
      const at = lines.findIndex((line) => re.test(line));
      if (at >= 0) found.push(`${path}:${at + 1} (${source})`);
    }
  }
  if (unread.length > 0) steps.push(notChecked("C8", `not a readable file: ${unread.join(", ")}`));
  if (found.length > 0) steps.push(fail("C8", `${found.length} forbidden pattern(s) in test files: ${found.join(", ")}`));
  return steps.length > 0 ? steps : [ok("C8", "no test file has a forbidden pattern")];
}

/** The commit where the branch left the default branch `base`, `null` when git cannot tell. */
function forkPoint(top: string, base: string): string | null {
  const refs = [base, `origin/${base}`].filter((ref) => gitOutput(top, "rev-parse", "--verify", "--quiet", `${ref}^{commit}`) !== null);
  return refs.length === 0 ? null : (gitOutput(top, "merge-base", "HEAD", ...refs)?.trim() ?? null);
}

/** The files the branch adds under `folder`, committed or not, a rename aside; `null` when git cannot tell. */
function addedOnBranch(top: string, base: string, folder: string): Set<string> | null {
  const from = forkPoint(top, base);
  const added = from ? gitOutput(top, "diff", "--name-only", "--diff-filter=A", "-M", "-z", from, "--", folder) : null;
  const untracked = gitOutput(top, "ls-files", "-z", "--others", "--exclude-standard", "--", folder);
  return added === null || untracked === null ? null : new Set([...names(added), ...names(untracked)]);
}

/**
 * C9: a file changed on the branch (since it left the default branch `base`, committed or not) that no glob of the
 * `## Scope` section of OVERVIEW.md matches is a WARN. The globs are the texts between backticks. The ticket folder is
 * always in scope.
 */
function checkScope(ctx: Context, dir: string, id: string, base: string): Step {
  const globs = sections(readText(join(dir, "OVERVIEW.md")) ?? "", /^Scope\s*$/i)
    .flatMap((s) => s.lines)
    .flatMap((line) => [...line.matchAll(/`([^`]+)`/g)].map((m) => m[1]!.trim()));
  if (globs.length === 0) return warn("C9", "OVERVIEW.md has no `## Scope` section with globs between backticks; changed files are not judged");
  const from = forkPoint(ctx.top, base);
  const changed = from ? gitOutput(ctx.top, "diff", "--name-only", "--no-renames", "-z", from, "--") : null;
  const untracked = gitOutput(ctx.top, "ls-files", "-z", "--others", "--exclude-standard");
  if (changed === null || untracked === null) return notChecked("C9", `cannot compare with the default branch ${base}`);
  const inScope = [`${ticketFolder(ctx.docsRoot, id)}/`, ...globs].map(matcher);
  const outside = [...new Set([...names(changed), ...names(untracked)])].filter((path) => !inScope.some((matches) => matches(path))).sort();
  if (outside.length === 0) return ok("C9", "every file changed on the branch is in the scope of OVERVIEW.md");
  const shown = outside.length <= SHOWN ? outside.join(", ") : `${outside.slice(0, SHOWN).join(", ")} and ${outside.length - SHOWN} more`;
  return warn("C9", `${outside.length} changed file(s) outside the scope of OVERVIEW.md: ${shown}`);
}

/** C10: every `*.md` page of the ticket is linked by INDEX.md; a link to `delegations/`, or to its index page, lists its records. */
function checkListed(top: string, dir: string, index: string): Step {
  let pages: string[];
  try {
    pages = filesBelow(dir).filter((p) => p.endsWith(".md") && p !== "INDEX.md");
  } catch {
    return notChecked("C10", "the ticket folder cannot be listed");
  }
  const linked = new Set(proseLines(index).flatMap(targetsOf).map((target) => linkedPath(top, dir, target)));
  const delegations = join(dir, "delegations");
  const records = [delegations, `${delegations}${sep}`, join(delegations, "000-README.md")].some((path) => linked.has(path));
  const unlisted = pages.filter((p) => !linked.has(join(dir, p)) && !(records && p.startsWith("delegations/")));
  return unlisted.length === 0 ? ok("C10", "INDEX.md lists every page of the ticket") : fail("C10", `pages INDEX.md does not link: ${unlisted.join(", ")}`);
}

/** The steps C1 to C5 and C7 to C10; `base` is the default branch. */
export function checkWiki(ctx: Context, id: string, base: string): Step[] {
  const dir = ticketDir(ctx, id);
  const index = readText(join(dir, "INDEX.md"));
  const ofIndex = (step: string, judge: (text: string) => Step): Step => (index === null ? notChecked(step, "INDEX.md is not a readable file") : judge(index));
  return [
    checkPages(ctx, dir),
    ofIndex("C2", checkStatus),
    ofIndex("C3", (text) => checkLinks(ctx.top, dir, text)),
    checkAdrIndex(ctx, dir, id, base),
    ...checkFindings(dir),
    checkAppendOnly(ctx.top, dir),
    ...checkTestLint(ctx.top),
    checkScope(ctx, dir, id, base),
    ofIndex("C10", (text) => checkListed(ctx.top, dir, text)),
  ];
}
