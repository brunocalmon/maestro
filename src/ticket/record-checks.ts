/**
 * The checks of `ticket check` over the records of a ticket (ADR 0030): the
 * rounds of `AUDIT.md` (C6), a result for each briefing (C11), the sections of
 * a briefing (C12), the verdict of an antagonist result (C13) and the
 * orchestration plan (C14), with the `checks_from` cut-off. Reads only.
 */
import { readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { readWorkflow } from "../config/workflow.js";
import { cellsOf, isApproved, markdownLines, orchestrationPlans, planObstacle, sections } from "../guards/ticket-state.js";
import { fail, git, ok, warn, type Step } from "../task/shell.js";
import { readText } from "./context.js";
import { frontMatter } from "./files.js";

/** Files of `delegations/` that record no delegation. */
export const NOT_A_DELEGATION: ReadonlySet<string> = new Set(["README.md", "000-README.md", "briefing.md"]);

const SECTIONS = ["Role", "Task", "Acceptance criteria", "Context", "Constraints", "Verification", "Expected output"];
const COLUMNS = ["Agent", "Task", "Stipulated context", "Chosen model", "Recommended model", "Justification"];
const VERDICTS = ["APPROVED", "CHANGES_REQUIRED", "ESCALATE_TO_HUMAN"];
/** A ticket with one of these statuses has been through an approved round. */
const NEEDS_APPROVAL = new Set(["APPROVED", "IMPLEMENTING", "VERIFYING", "DONE"]);
/** How many names a WARN line lists before it only counts them. */
const SHOWN = 5;

/** A finding about one record: `number` is its delegation number, `null` without one. */
interface Finding {
  old: boolean;
  name: string;
  detail: string;
}

const numberOf = (name: string): number | null => {
  const digits = /^(\d+)/.exec(name)?.[1];
  return digits === undefined ? null : Number(digits);
};

const listed = (names: readonly string[]): string =>
  names.length <= SHOWN ? names.join(", ") : `${names.slice(0, SHOWN).join(", ")} and ${names.length - SHOWN} more`;

/** One FAIL line for the findings from `checks_from` on, one WARN line for the older ones. */
function grouped(id: string, what: string, findings: readonly Finding[], from: number | null): Step[] {
  const strict = findings.filter((f) => !f.old);
  const old = findings.filter((f) => f.old);
  const steps: Step[] = [];
  if (strict.length > 0) steps.push(fail(id, `${strict.length} ${what}: ${strict.map((f) => (f.detail === "" ? f.name : `${f.name} (${f.detail})`)).join(", ")}`));
  if (old.length > 0) steps.push(warn(id, `${old.length} ${what}, below delegation ${from}: ${listed(old.map((f) => f.name))}`));
  return steps;
}

/** What the text says about the criteria: whether it has a table of 9, whether all are PASS, and its verdict lines. */
function judge(lines: readonly string[]): { table: boolean; allPass: boolean; verdicts: string[] } {
  const bare = (value: string): string => value.replace(/[*`]/g, "").trim();
  const verdicts: string[] = [];
  let table = false;
  let allPass = false;
  let result: number | null = null;
  let rows = new Map<number, string>();
  let count = 0;
  const close = (): void => {
    const nine = count === 9 && rows.size === 9 && [1, 2, 3, 4, 5, 6, 7, 8, 9].every((n) => ["PASS", "WARN", "FAIL"].includes(rows.get(n) ?? ""));
    if (nine) {
      table = true;
      allPass = [...rows.values()].every((v) => v === "PASS");
    }
    result = null;
    rows = new Map();
    count = 0;
  };
  for (const line of [...lines.map((each) => each.trim()), ""]) {
    const verdict = /^[*`]*VERDICT:(.*)$/.exec(line)?.[1];
    if (verdict !== undefined) verdicts.push(bare(verdict).replace(/\.$/, ""));
    if (!line.startsWith("|")) {
      close();
      continue;
    }
    const cells = cellsOf(line);
    if (result === null) result = cells.findIndex((c) => bare(c).toLowerCase() === "result");
    else if (/^\d+$/.test(bare(cells[0] ?? ""))) {
      rows.set(Number(bare(cells[0] ?? "")), bare(cells[result] ?? ""));
      count += 1;
    }
  }
  return { table, allPass, verdicts };
}

/** Why a round or a result is not sound, or `""` when it is. */
function unsound({ table, allPass, verdicts }: ReturnType<typeof judge>): string {
  const problems: string[] = [];
  if (!table) problems.push("no table of 9 criteria, each PASS, WARN or FAIL");
  if (verdicts.length === 0) problems.push("no VERDICT: line");
  else if (!VERDICTS.includes(verdicts.at(-1)!)) problems.push(`VERDICT: is not ${VERDICTS.join(", ")}`);
  else if (verdicts.at(-1) === "APPROVED" && table && !allPass) problems.push("APPROVED without 9 PASS");
  return problems.join("; ");
}

/** The delegation numbers a round heading cites, as `delegation 047` or `step 108`. */
function cited(heading: string): string[] {
  const list = /\b(?:delegations?|steps?)\s+(\d+[a-z]?(?![\w-])(?:\s*(?:,|and|&|\/)\s*\d+[a-z]?(?![\w-]))*)/gi;
  return [...heading.matchAll(list)].flatMap((m) => m[1]!.match(/\d+[a-z]?/g) ?? []);
}

/**
 * The delivery a round heading names, in `## Round <N> — <delivery>`: the words after the number, up to a `:` or a `(`,
 * without regard to case. Rounds that name none are one delivery.
 */
function deliveryOf(name: string): string {
  const words = name.replace(/^Round\s+\d+[a-z]?/i, "").replace(/^[\s—–,.:-]+/, "").split(/[:(]/)[0]!;
  return words.replace(/[\s—–,.-]+$/, "").replace(/\s+/g, " ").toLowerCase();
}

/**
 * C6: each round is sound, no delivery passes 3 rounds without an escalation, and the status has the verdict it needs.
 * Round numbers run on across the ticket, so a delivery's rounds are counted and not read from the heading. They are
 * counted since its last approved round: a sound `APPROVED` one restarts the count and the escalation.
 */
function checkRounds(top: string, audit: string, status: string, records: readonly string[], from: number | null): Step[] {
  const bare = (n: string): string => n.replace(/^0+/, "");
  const antagonists = new Set(records.flatMap((name) => /^(\d+[a-z]?)-antagonist-brief\.md$/i.exec(name)?.slice(1).map(bare) ?? []));
  const findings: Finding[] = [];
  /** Per delivery: since its last sound approval, round numbers, cited antagonist delegations and escalation; its last round. */
  const deliveries = new Map<string, { numbers: Set<number>; cited: Set<string>; escalated: boolean; last: { name: string; old: boolean; approved: boolean } }>();
  let approved = false;
  const rounds = sections(audit, /^Round\s+\d+\b/i).map(({ heading, lines }) => {
    const name = heading.replace(/^##\s+/, "");
    const numbers = cited(name);
    const old = from !== null && numbers.length > 0 && numbers.every((n) => Number.parseInt(n, 10) < from);
    const said = judge(lines);
    const passed = said.verdicts.at(-1) === "APPROVED";
    const last = { name: `"${name}"`, old, approved: passed };
    const key = deliveryOf(name);
    const delivery = deliveries.get(key) ?? { numbers: new Set<number>(), cited: new Set<string>(), escalated: false, last };
    deliveries.set(key, delivery);
    delivery.last = last;
    delivery.numbers.add(Number(/^Round\s+(\d+)/i.exec(name)![1]));
    for (const n of numbers.map(bare)) if (antagonists.has(n)) delivery.cited.add(n);
    const beyond = Math.max(delivery.numbers.size, delivery.cited.size) > 3 && !delivery.escalated;
    const why = unsound(said);
    const detail = [why, beyond ? "beyond 3 rounds of the delivery without an earlier VERDICT: ESCALATE_TO_HUMAN" : ""].filter(Boolean).join("; ");
    if (detail !== "") findings.push({ old, name: `"${name}"`, detail });
    delivery.escalated ||= said.verdicts.includes("ESCALATE_TO_HUMAN");
    if (passed && why === "") {
      delivery.numbers.clear();
      delivery.cited.clear();
      delivery.escalated = false;
    }
    approved ||= passed;
    return { old };
  });

  const needed = NEEDS_APPROVAL.has(status) && readWorkflow(top).settings.antagonist.mandatory;
  const missing = needed && !approved;
  // With no approved round at all, the one message below says so; a delivery that ends unapproved is named otherwise.
  const open = needed && approved ? [...deliveries.values()].map((d) => d.last).filter((r) => !r.approved) : [];
  const allOld = from !== null && rounds.length > 0 && rounds.every((r) => r.old);
  const steps = [false, true].flatMap((old) => {
    const mine = findings.filter((f) => f.old === old);
    const parts: string[] = [];
    if (mine.length > 0) {
      const names = old ? listed(mine.map((f) => f.name)) : mine.map((f) => `${f.name} (${f.detail})`).join(", ");
      parts.push(`${mine.length} round(s) of AUDIT.md are not sound${old ? `, below delegation ${from}` : ""}: ${names}`);
    }
    if (missing && allOld === old) parts.push(`status ${status} needs a round with VERDICT: APPROVED and AUDIT.md has none`);
    const pending = open.filter((r) => r.old === old).map((r) => r.name);
    if (pending.length > 0) {
      parts.push(`status ${status} needs VERDICT: APPROVED in the last round of each delivery, and it is not in ${old ? listed(pending) : pending.join(", ")}`);
    }
    return parts.length === 0 ? [] : [(old ? warn : fail)("C6", parts.join("; "))];
  });
  return steps.length > 0 ? steps : [ok("C6", "the rounds of AUDIT.md and the verdict the status needs")];
}

/** Why the briefing does not have the seven sections in order, or `""`. */
function sectionsProblem(brief: string): string {
  const headings = markdownLines(brief).flatMap((line) => /^ {0,3}##\s+(.*?)\s*#*$/.exec(line)?.[1]?.toLowerCase() ?? []);
  const at = SECTIONS.map((name) => headings.indexOf(name.toLowerCase()));
  const missing = SECTIONS.filter((_, i) => at[i] === -1);
  if (missing.length > 0) return `missing ${missing.join(", ")}`;
  return at.every((position, i) => i === 0 || position > at[i - 1]!) ? "" : "out of order";
}

/**
 * Whether git shows the approved plan recorded before the first delegation record: `problem` when it does not,
 * `unknown` when it cannot tell, neither when it does.
 */
function planOrder(top: string, dir: string): { problem?: string; unknown?: string; number: number | null } {
  const rel = (path: string): string => relative(top, path);
  const added = git(top, "log", "--reverse", "--no-renames", "--diff-filter=A", "--name-only", "--format=commit %H", "--", rel(join(dir, "delegations")));
  if (added.status !== 0) return { unknown: "git log failed", number: null };
  const first = added.stdout
    .split(/^commit /m)
    .map((block) => block.split("\n").filter((line) => line !== ""))
    .map(([hash, ...paths]) => ({ hash, names: paths.map((p) => p.slice(p.lastIndexOf("/") + 1)).filter((n) => !NOT_A_DELEGATION.has(n)) }))
    .find((commit) => commit.names.length > 0);
  if (first?.hash === undefined) return { unknown: "no delegation record is committed", number: null };
  const numbers = first.names.map(numberOf).filter((n) => n !== null);
  const number = numbers.length === 0 ? null : Math.min(...numbers);
  const approvedAt = (commit: string): boolean | null => {
    const shown = git(top, "show", `${commit}:${rel(join(dir, "AUDIT.md"))}`);
    if (shown.status !== 0) return null;
    return orchestrationPlans(shown.stdout).some(isApproved);
  };
  const short = first.hash.slice(0, 7);
  if (approvedAt(first.hash) !== true) return { problem: `no approved plan until after the first delegation record: commit ${short} adds the record and its AUDIT.md records none`, number };
  if (approvedAt(`${first.hash}^`) !== true) return { unknown: `commit ${short} adds the record and the approval together`, number };
  return { number };
}

/** C14: the plan has its columns and a date, and git does not show it approved after the first delegation. */
function checkPlanRecord(top: string, dir: string, records: readonly string[], from: number | null): Step[] {
  if (records.length === 0) return [ok("C14", "no delegation record: no plan is required yet")];
  const file = join(dir, "AUDIT.md");
  // Without an approved plan there is nothing to complete: D1 reports that.
  if (planObstacle(file) !== null) return [];
  const { heading, lines } = sections(readText(file)!, /^Orchestration plan\b/i).at(-1)!;
  const headers = lines.map((l) => l.trim()).filter((l, i, all) => l.startsWith("|") && !(all[i - 1] ?? "").startsWith("|")).map((l) => cellsOf(l).map((c) => c.toLowerCase()));
  const lacking = headers
    .map((header) => COLUMNS.filter((c) => !header.includes(c.toLowerCase())))
    .reduce((best, each) => (each.length < best.length ? each : best), COLUMNS);
  const dated = [heading, ...lines.filter((l) => /^\s*\*\*(Date|Decision):\*\*/i.test(l))].some((l) => /\b\d{4}-\d{2}-\d{2}\b/.test(l));
  const order = planOrder(top, dir);

  const allOld = from !== null && records.every((name) => (numberOf(name) ?? from) < from);
  const firstOld = from !== null && order.number !== null && order.number < from;
  const problems = [
    ...(lacking.length > 0 ? [{ old: allOld, text: `the plan has no column ${lacking.join(", ")}` }] : []),
    ...(dated ? [] : [{ old: allOld, text: "the plan has no date (YYYY-MM-DD)" }]),
    ...(order.problem === undefined ? [] : [{ old: firstOld, text: order.problem }]),
  ];
  const steps = [false, true].flatMap((old) => {
    const texts = problems.filter((p) => p.old === old).map((p) => p.text);
    return texts.length === 0 ? [] : [(old ? warn : fail)("C14", `AUDIT.md: ${texts.join("; ")}`)];
  });
  if (steps.length > 0) return steps;
  const when =
    order.unknown === undefined
      ? "an approved plan was committed before the first delegation record"
      : `whether it was approved before the first delegation record cannot be judged (${order.unknown})`;
  return [ok("C14", `the plan has its columns and a date; ${when}; who wrote the approval cannot be judged`)];
}

/** `checks_from` of INDEX.md: what is written, and the number it means (`null` when absent or not a positive integer). */
export function cutOff(dir: string): { declared: string | undefined; from: number | null } {
  const index = frontMatter(readText(join(dir, "INDEX.md")) ?? "");
  const declared = typeof index === "string" ? undefined : index.checks_from?.replace(/^(["'])(.*)\1$/, "$2");
  return { declared, from: declared !== undefined && /^[1-9]\d*$/.test(declared) ? Number(declared) : null };
}

/**
 * Checks 6 and 11 to 14, after `plan`, the steps of D1. A record of a delegation below `checks_from` of INDEX.md is
 * WARN where it would be FAIL; an invalid value is a WARN and everything is judged strictly.
 */
export function checkDelegationRecords(top: string, dir: string, plan: readonly Step[]): Step[] {
  const { declared, from } = cutOff(dir);
  const index = frontMatter(readText(join(dir, "INDEX.md")) ?? "");
  const value = (key: string): string | undefined => (typeof index === "string" ? undefined : index[key]?.replace(/^(["'])(.*)\1$/, "$2"));
  const steps: Step[] = [];
  if (declared !== undefined && from === null) steps.push(warn("C0", `INDEX.md: checks_from "${declared}" is not a positive integer; every record is judged strictly`));

  const folder = join(dir, "delegations");
  let names: string[] = [];
  try {
    names = readdirSync(folder, { withFileTypes: true }).filter((e) => e.isFile() && !NOT_A_DELEGATION.has(e.name)).map((e) => e.name).sort();
  } catch {
    // No delegations folder: no record.
  }
  const older = (name: string): boolean => from !== null && (numberOf(name) ?? from) < from;
  const allOld = from !== null && names.every(older);
  // ADR 0029 for a ticket without the key; with it, a plan missing for old records only is a WARN.
  steps.push(...plan.map((step) => (!step.ok && names.length > 0 && allOld ? { ok: true, line: step.line.replace(/^FAIL/, "WARN") } : step)));

  const audit = readText(join(dir, "AUDIT.md")) ?? "";
  steps.push(...checkRounds(top, audit, value("status") ?? "", names, from));

  const unpaired: Finding[] = [];
  const unordered: Finding[] = [];
  const unjudged: Finding[] = [];
  const read = (name: string): string => readText(join(folder, name)) ?? "";
  for (const name of names) {
    const brief = /^(\d+[a-z]?-[a-z][a-z0-9-]*)-brief\.md$/i.exec(name)?.[1];
    if (brief !== undefined) {
      const result = names.find((n) => n.toLowerCase() === `${brief}-result.md`.toLowerCase());
      if (result === undefined || read(result).trim() === "") unpaired.push({ old: older(name), name: brief, detail: "" });
      const problem = sectionsProblem(read(name));
      if (problem !== "") unordered.push({ old: older(name), name, detail: problem });
    }
    if (/^\d+[a-z]?-antagonist-result\.md$/i.test(name)) {
      const problem = unsound(judge(markdownLines(read(name))));
      if (problem !== "") unjudged.push({ old: older(name), name, detail: problem });
    }
  }
  const or = (found: Step[], id: string, what: string): Step[] => (found.length > 0 ? found : [ok(id, what)]);
  steps.push(...or(grouped("C11", "briefing(s) without a result", unpaired, from), "C11", "every briefing has its result"));
  steps.push(...or(grouped("C12", "briefing(s) without the seven sections in order", unordered, from), "C12", "every briefing has its seven sections in order"));
  steps.push(...or(grouped("C13", "antagonist result(s) without a sound verdict", unjudged, from), "C13", "every antagonist result has its criteria and verdict"));
  steps.push(...checkPlanRecord(top, dir, names, from));
  return steps;
}
