import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { declaredModels, type DeclaredModel } from "../agents/project.js";
import { defaultAgentDeclarations } from "../config/schema.js";
import { oldLayoutFail, oldLayoutTickets, outsideLayout } from "../docs/scan.js";
import { readWorkflow } from "../config/workflow.js";
import { CONFIG_PATH } from "../config/write.js";
import { kindFolder, ROOT_FILE, type DocsSettings } from "../docs/layout.js";
import { isApproved, isInside, markdownLines, orchestrationPlans, planObstacle, type OrchestrationPlan } from "../guards/ticket-state.js";
import { fail, git, ok, realPath, warn, type Outcome, type Step } from "../task/shell.js";
import { isReadableFile, readText, ticketDir, type Context } from "./context.js";
import { frontMatter, nextSessionBlock, phaseStates, readProgress, type Progress } from "./files.js";
import { logEntries, notFiles, RECORDS_FORMS } from "./records.js";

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

/**
 * L2 and L3 judge the last dated entry only: older entries are not required to say anything, and a file they list may have moved.
 * L2: its last Records line is `none: <reason>` or lists only existing files. L3: one WARN for each path of that line that is not a file.
 */
function checkRecords(top: string, logbook: string): Step[] {
  const last = logEntries(logbook).at(-1);
  if (last === undefined) return [ok("L2", "LOGBOOK.md has no dated entry that needs a Records line"), ok("L3", "no Records line lists a path")];
  const missing = notFiles(top, last.paths);
  const l2 =
    last.recorded && missing.length === 0
      ? ok("L2", "the last LOGBOOK.md entry has its Records line")
      : warn("L2", `LOGBOOK.md:${last.line}: the last entry has no valid Records line; append to it a new Records line (the last one counts): ${RECORDS_FORMS}`);
  if (missing.length === 0) return [l2, ok("L3", "every path listed in the last entry's Records line exists")];
  return [l2, ...missing.map((m) => warn("L3", `LOGBOOK.md:${m.line}: Records lists ${m.path}, which does not exist as a file; create or restore it, or append to the entry a new Records line with the correct path`))];
}

/** The `*.md` files directly in `<top>/<folder>`, the README aside, with their text and front matter (empty when there is none). */
function documentsOf(top: string, folder: string): { path: string; text: string; front: Record<string, string> }[] {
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

/** A CRLF file is read like an LF one. */
const lf = (text: string): string => text.replace(/\r\n/g, "\n");

/** A front matter value without its YAML quotes. */
const unquoted = (value: string | undefined): string | undefined => value?.replace(/^(["'])(.*)\1$/, "$2");

/** A path, as written or linked, that ends in a file of `rfcs/` or `discussions/`. */
const ORIGIN = /(?<![\w./-])(?:[\w.-]*\/)*(?:rfcs|discussions)\/[\w.-]+\.md(?![\w-])/g;

/** The text a reader sees: nothing inside a code fence or an HTML comment. */
const shownText = (text: string): string => markdownLines(text).join("\n").replace(/<!--[\s\S]*?-->/g, "");

const isFile = (path: string): boolean => existsSync(path) && statSync(path).isFile();

/**
 * Whether the ADR at `path` cites an RFC or a discussion that exists, from its own folder, the repository root or the docs root.
 * A leading `/` is the repository root. A URL is no origin: what follows its scheme starts with `//`.
 */
function citesOrigin(top: string, docs: DocsSettings, path: string, shown: string): boolean {
  const folders = [join(top, kindFolder(docs, "rfcs")), join(top, kindFolder(docs, "discussions"))];
  const bases = [dirname(join(top, path)), top, join(top, docs.root)];
  const isOrigin = (file: string): boolean => folders.includes(dirname(file)) && !file.endsWith(`/${ROOT_FILE}`) && isFile(file);
  return [...shown.matchAll(ORIGIN)].some(([cited]) => {
    if (cited.startsWith("//")) return false;
    return cited.startsWith("/") ? isOrigin(join(top, cited)) : bases.some((base) => isOrigin(resolve(base, cited)));
  });
}

/**
 * The files the ADR index of the ticket links, inline or by reference, as absolute paths. A target is read from the
 * index's folder and from the repository root; with a leading `/`, from the repository root only.
 */
function linkedByIndex(top: string, dir: string): Set<string> {
  const index = join(dir, "adr", "000-index.md");
  const shown = shownText(lf(readText(index) ?? ""));
  const targets = [...shown.matchAll(/\]\(\s*<?([^)\s#?>]+)|^ {0,3}\[[^\]]+\]:\s*<?([^\s#?>]+)/gm)].map((m) => m[1] ?? m[2]!);
  return new Set(targets.flatMap((target) => (target.startsWith("/") ? [join(top, target)] : [resolve(dirname(index), target), join(top, target)])));
}

/** The `NNNN` of an ADR file name; a file without one counts as higher than any number, so it is always checked. */
const adrNumber = (path: string): number => Number(/\/(\d{4})-[^/]*$/.exec(path)?.[1] ?? Infinity);

/**
 * K1 and K2 (ADR 0028): an ADR of the ticket (linked by the ticket's `adr/000-index.md`, or with its id in the front matter) cites its origin, and each accepted RFC of the ticket is cited by an ADR.
 * K1 starts at `workflow.docs.adr_origin_from`; an invalid value is a WARN and every ADR is checked.
 */
function checkOrigins(ctx: Context, id: string): Step[] {
  const { settings, problems } = readWorkflow(ctx.top);
  const { docs } = settings;
  const invalid = problems
    .filter((p) => p.path === "workflow.docs.adr_origin_from")
    .map((p) => warn("K1", `${CONFIG_PATH}: ${p.path} ${p.reason}: every ADR is checked`));
  const from = docs.adr_origin_from ?? 0;
  const adrs = documentsOf(ctx.top, kindFolder(docs, "adr"));
  const linked = linkedByIndex(ctx.top, ticketDir(ctx, id));
  const orphans = adrs.filter(
    (a) => adrNumber(a.path) >= from && (unquoted(a.front.ticket) === id || linked.has(join(ctx.top, a.path))) && !citesOrigin(ctx.top, docs, a.path, shownText(a.text)),
  );
  const missing = orphans.map((a) => warn("K1", `${a.path} cites no origin; add a link to its RFC in ${docs.root}/rfcs/ or its discussion in ${docs.root}/discussions/`));
  const k1 = [...invalid, ...missing];
  const cites = (name: string): boolean => {
    const re = new RegExp(`(?<![\\w-])rfcs/${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`);
    return adrs.some((a) => re.test(shownText(a.text)));
  };
  const uncited = documentsOf(ctx.top, kindFolder(docs, "rfcs")).filter(
    (r) => unquoted(r.front.ticket) === id && unquoted(r.front.status) === "accepted" && !cites(r.path.slice(r.path.lastIndexOf("/") + 1)),
  );
  const k2 = uncited.map((r) => warn("K2", `${r.path} is accepted and no ADR cites it; write its ADR in ${docs.adr}/ with a link to it, or change its status`));
  return [
    ...(k1.length > 0 ? k1 : [ok("K1", "every ADR of the ticket cites its origin")]),
    ...(k2.length > 0 ? k2 : [ok("K2", "every accepted RFC of the ticket is cited by an ADR")]),
  ];
}

/** K3 (ADR 0028): a ticket whose INDEX.md says `type: new-task` links a PRD that exists. */
function checkPrd(ctx: Context, dir: string): Step {
  const raw = readText(join(dir, "INDEX.md"));
  if (raw === null) return notChecked("K3", "INDEX.md is not a readable file");
  const text = lf(raw);
  const front = frontMatter(text);
  if (typeof front === "string" || unquoted(front.type) !== "new-task") return ok("K3", "not a new task; no PRD required");
  const prds = kindFolder(readWorkflow(ctx.top).settings.docs, "prds");
  const linked = [...markdownLines(text).join("\n").matchAll(/\]\(<?([^)\s#>]+\.md)/g)].some(([, target]) => {
    const path = resolve(dir, target!);
    return isInside(path, join(ctx.top, prds)) && !path.endsWith(`/${ROOT_FILE}`) && existsSync(path) && statSync(path).isFile();
  });
  return linked ? ok("K3", "INDEX.md links the PRD of this new task") : warn("K3", `INDEX.md: type is new-task and it links no PRD; write one with \`maestro docs new prd <slug>\` and link the file under ${prds}/`);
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

/** The files of `delegations/` that record no delegation: the READMEs and the briefing template `ticket init` copies. */
const NOT_A_DELEGATION = new Set(["README.md", "000-README.md", "briefing.md"]);

/** The first delegation record of the ticket, by name, or `null`. */
function delegationRecord(dir: string): string | null {
  try {
    const found = readdirSync(join(dir, "delegations"), { withFileTypes: true })
      .filter((e) => !e.isDirectory() && !e.name.startsWith(".") && !NOT_A_DELEGATION.has(e.name))
      .map((e) => `delegations/${e.name}`)
      .sort();
    return found[0] ?? null;
  } catch {
    return null;
  }
}

/** The ranking of model names; `inherit` is not a model and is never judged. */
const MODEL_RANK: Readonly<Record<string, number>> = { haiku: 1, sonnet: 2, opus: 3, fable: 3 };

/** Whether a row of the plan has the role under "Agent" and the model under "Chosen model". */
function approves(plan: OrchestrationPlan, { role, model }: DeclaredModel): boolean {
  const starts = (cell: string | undefined, word: string): boolean => new RegExp(`^[\\s\`*_]*${word}(?![\\w-])`, "i").test(cell ?? "");
  return plan.rows.some((row) => starts(row["agent"], role) && starts(row["chosen model"], model));
}

/**
 * D1 (ADR 0029): a ticket with a delegation record has an approved orchestration plan, and a model ranked above the
 * factory default of its role is in a row of an approved plan of the ticket. A model outside the ranking is a WARN.
 */
function checkPlan(top: string, dir: string): Step[] {
  const file = join(dir, "AUDIT.md");
  const steps: Step[] = [];
  const record = delegationRecord(dir);
  const obstacle = record === null ? null : planObstacle(file);
  if (obstacle !== null) steps.push(fail("D1", `${record} is a delegation record and AUDIT.md has no approved plan: ${obstacle}`));
  const { agents, problem } = declaredModels(top);
  if (problem !== null) steps.push(warn("D1", `not checked: the models of the agents, ${problem}`));
  const approved = orchestrationPlans(readText(file) ?? "").filter(isApproved);
  const factory = defaultAgentDeclarations();
  for (const agent of agents) {
    const { name, role, model } = agent;
    if (model === "inherit") continue;
    const rank = MODEL_RANK[model];
    if (rank === undefined) {
      steps.push(warn("D1", `agent ${name} declares model ${model}, which is not ranked (${Object.keys(MODEL_RANK).join(", ")}); it is not judged`));
      continue;
    }
    // A role whose default is not ranked (the maestro's `inherit`) has nothing to be above.
    const base = MODEL_RANK[factory[role].model];
    if (base === undefined || rank <= base || approved.some((plan) => approves(plan, agent))) continue;
    steps.push(
      fail("D1", `agent ${name} declares model ${model}, above the default ${factory[role].model} of the ${role} role, and no approved plan in AUDIT.md has a row with ${role} under "Agent" and ${model} under "Chosen model"`),
    );
  }
  if (steps.length > 0) return steps;
  const found = record === null ? "no delegation is recorded" : "AUDIT.md records an approved orchestration plan";
  return [ok("D1", `${found} and no agent is above its default model`)];
}

/** `maestro ticket check`: every step runs; a step whose input failed earlier prints `not checked`. Read only. */
export function checkTicket(ctx: Context, id: string): Outcome {
  const steps = ticketSteps(ctx, id);
  const count = (prefix: string): number => steps.filter((s) => s.line.startsWith(`${prefix} `)).length;
  const failures = count("FAIL");
  const summary = `check: ${count("OK")} OK, ${count("WARN")} WARN, ${failures} FAIL`;
  return { output: [...steps.map((s) => s.line), summary].join("\n"), exitCode: failures === 0 ? 0 : 1 };
}

/** The steps of `ticket check`, which `doctor` also reads. */
export function ticketSteps(ctx: Context, id: string): Step[] {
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
  if (noLogbook !== null) steps.push(notChecked("L2", noLogbook), notChecked("L3", noLogbook));
  else {
    const logbook = readText(join(dir, "LOGBOOK.md")) ?? "";
    steps.push(...checkRecords(ctx.top, logbook));
  }

  steps.push(...checkOutside(dir));
  steps.push(...checkOrigins(ctx, id), checkPrd(ctx, dir));
  steps.push(...checkLayout(ctx));
  steps.push(...checkPlan(ctx.top, dir));
  return steps;
}
