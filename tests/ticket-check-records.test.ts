import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { stringify } from "yaml";
import { afterEach, describe, expect, it } from "vitest";
import { TEMPLATE_VERSION } from "../src/config/schema";
import { indexText, makeTicketRepo, outLines, seedTicket, ticket } from "./ticket-fixtures";
import { git, type TaskRepo } from "./task-fixtures";

let repo: TaskRepo;
afterEach(() => repo?.cleanup());

const RESOURCES = join(__dirname, "..", "resources", "templates");
const SECTIONS = ["Role", "Task", "Acceptance criteria", "Context", "Constraints", "Verification", "Expected output"];
const BRIEF = SECTIONS.map((s) => `## ${s}\n\ntext\n`).join("\n");
const COLUMNS = ["Agent", "Task", "Stipulated context", "Chosen model", "Recommended model", "Justification"];

function table(values: readonly string[] = Array<string>(9).fill("PASS")): string {
  return ["| # | Criterion | Result | Evidence |", "|---|---|---|---|", ...values.map((v, i) => `| ${i + 1} | criterion | ${v} | file:1 |`)].join("\n");
}
const VERDICT = "VERDICT: APPROVED";
const round = (heading: string, body = `${table()}\n\n${VERDICT}`): string => `## ${heading}\n\n${body}\n`;
const FAILING = [...Array<string>(8).fill("PASS"), "FAIL"];

interface Plan {
  columns?: readonly string[];
  date?: string | null;
  decision?: string | null;
}
function plan(p: Plan = {}): string {
  const columns = p.columns ?? COLUMNS;
  const row = columns.map((c) => (c === "Agent" ? "executor" : c.endsWith("model") ? "sonnet" : "text"));
  return [
    "## Orchestration plan", "", `| ${columns.join(" | ")} |`, `|${"---|".repeat(columns.length)}`, `| ${row.join(" | ")} |`, "",
    ...(p.date === null ? [] : [`**Date:** ${p.date ?? "2026-01-02"}`]),
    ...(p.decision === null ? [] : [`**Decision:** ${p.decision ?? "approved"}`]),
    "",
  ].join("\n");
}

interface Ticket {
  status?: string;
  /** The `checks_from` value; left out without it. */
  from?: string;
  audit?: string | null;
  records?: Record<string, string>;
}
function seed(t: Ticket = {}): string {
  repo = makeTicketRepo();
  let index = indexText("TKT-1", "full", t.status ?? "DRAFT");
  if (t.from !== undefined) index = index.replace("updated:", `checks_from: ${t.from}\nupdated:`);
  const dir = seedTicket(repo, { index });
  if (t.audit !== null) writeFileSync(join(dir, "AUDIT.md"), t.audit ?? `# Audit\n\n${plan()}`);
  write(dir, t.records ?? {});
  return dir;
}
function write(dir: string, records: Record<string, string>): void {
  mkdirSync(join(dir, "delegations"), { recursive: true });
  for (const [name, text] of Object.entries(records)) writeFileSync(join(dir, "delegations", name), text);
}
const commit = (message: string): void => {
  git(repo.project, "add", ".");
  git(repo.project, "commit", "-m", message);
};
function config(mandatory: boolean): void {
  mkdirSync(join(repo.project, ".maestro"), { recursive: true });
  const workflow = { antagonist: { mandatory } };
  writeFileSync(join(repo.project, ".maestro", "config.yaml"), stringify({ version: TEMPLATE_VERSION, project: { name: "p" }, agents: {}, skills: { sources: [] }, workflow }));
}
const check = (): string[] => outLines(ticket(repo.project, "check", "--ticket", "TKT-1"));
const of = (id: string): string[] => check().filter((l) => l.split(" ")[1] === id);
const pair = (nnn: string, role = "executor"): Record<string, string> => ({ [`${nnn}-${role}-brief.md`]: BRIEF, [`${nnn}-${role}-result.md`]: "done\n" });
const OK = (id: string) => [expect.stringMatching(new RegExp(`^OK ${id} `))];
const one = (level: string, id: string, text: RegExp) => [expect.stringMatching(new RegExp(`^${level} ${id} .*${text.source}`))];

describe("ticket check C6: the rounds of AUDIT.md", () => {
  const audit = (...rounds: string[]): string => `# Audit\n\n${plan()}\n${rounds.join("\n")}`;

  it("passes rounds with 9 criteria, valid values and a consistent verdict", () => {
    seed({ status: "VERIFYING", audit: audit(round("Round 1 — implementation", `${table(FAILING)}\n\nVERDICT: CHANGES_REQUIRED`), round("Round 2 — implementation")) });
    expect(of("C6")).toEqual(OK("C6"));
  });

  it("ignores a placeholder heading, a level-3 round and a fenced one", () => {
    seed({ audit: audit("## Round <N> — analysis\n\nnothing\n", "## Round history\n\n### Round 1 — old\n\nprose\n", "```\n## Round 1\n```\n") });
    expect(of("C6")).toEqual(OK("C6"));
  });

  it.each([
    ["no table", VERDICT, /Round 1.*9 criteria/],
    ["8 criteria", `${table(Array<string>(8).fill("PASS"))}\n\nVERDICT: CHANGES_REQUIRED`, /9 criteria/],
    ["an invalid value", `${table([...Array<string>(8).fill("PASS"), "OK"])}\n\nVERDICT: CHANGES_REQUIRED`, /9 criteria/],
    ["no verdict", table(), /VERDICT/],
    ["an unknown verdict", `${table()}\n\nVERDICT: REJECTED`, /VERDICT/],
    ["APPROVED with a FAIL", `${table(FAILING)}\n\n${VERDICT}`, /APPROVED with a FAIL/],
  ])("fails a round with %s", (_name, body, why) => {
    seed({ audit: audit(round("Round 1 — implementation", body)) });
    expect(of("C6")).toEqual(one("FAIL", "C6", why));
  });

  it("passes an APPROVED round with WARNs, which are suggestions", () => {
    seed({ status: "APPROVED", audit: audit(round("Round 1", `${table([...Array<string>(7).fill("PASS"), "WARN", "WARN"])}\n\n${VERDICT}`)) });
    expect(of("C6")).toEqual(OK("C6"));
  });

  it("accepts bold and code marks around values and the verdict", () => {
    seed({ audit: audit(round("Round 1", `${table(Array<string>(9).fill("**PASS**"))}\n\n\`VERDICT: APPROVED\``)) });
    expect(of("C6")).toEqual(OK("C6"));
  });

  const changes = `${table(FAILING)}\n\nVERDICT: CHANGES_REQUIRED`;
  const escalate = `${table(FAILING)}\n\nVERDICT: ESCALATE_TO_HUMAN`;
  const rounds = (third: string): string[] => [round("Round 1", changes), round("Round 2", changes), round("Round 3", third), round("Round 4")];

  it("fails a round above 3 without an earlier ESCALATE_TO_HUMAN", () => {
    seed({ audit: audit(...rounds(changes)) });
    expect(of("C6")).toEqual(one("FAIL", "C6", /Round 4.*ESCALATE_TO_HUMAN/));
  });

  it("accepts a round above 3 after an ESCALATE_TO_HUMAN", () => {
    seed({ audit: audit(...rounds(escalate)) });
    expect(of("C6")).toEqual(OK("C6"));
  });

  it("counts per delivery named in the heading, while the numbers run on across the ticket", () => {
    seed({ audit: audit(round("Round 1 — analysis", changes), round("Round 2 — slice A"), round("Round 3 — slice B", changes), round("Round 4 — slice B")) });
    expect(of("C6")).toEqual(OK("C6"));
  });

  it("fails a fourth round of one delivery, whatever the numbers of the others", () => {
    const four = [round("Round 1 — slice A", changes), round("Round 2 — slice A", changes), round("Round 3 — slice B"), round("Round 4 — slice A", changes), round("Round 5 — slice A")];
    seed({ audit: audit(...four) });
    expect(of("C6")).toEqual(one("FAIL", "C6", /"Round 5 — slice A" \(beyond 3 rounds/));
  });

  it("does not take the escalation of another delivery", () => {
    seed({ audit: audit(round("Round 1 — slice A", escalate), ...[2, 3, 4].map((n) => round(`Round ${n} — slice B`, changes)), round("Round 5 — slice B")) });
    expect(of("C6")).toEqual(one("FAIL", "C6", /Round 5 — slice B/));
  });

  it("passes four approved rounds of one delivery", () => {
    seed({ status: "VERIFYING", audit: audit(...[1, 2, 3, 4].map((n) => round(`Round ${n} — verification`))) });
    expect(of("C6")).toEqual(OK("C6"));
  });

  it("passes a reopened analysis, approved again", () => {
    const reopened = [changes, undefined, changes, undefined].map((body, i) => round(`Round ${i + 1} — analysis`, body));
    seed({ status: "APPROVED", audit: audit(...reopened) });
    expect(of("C6")).toEqual(OK("C6"));
  });

  it("fails a fourth round without approval after an earlier approval, counted from it", () => {
    const after = [undefined, changes, changes, changes, undefined].map((body, i) => round(`Round ${i + 1} — slice A`, body));
    seed({ audit: audit(...after) });
    expect(of("C6")).toEqual(one("FAIL", "C6", /1 round\(s\) of AUDIT.md are not sound: "Round 5 — slice A" \(beyond 3 rounds/));
  });

  it("restarts nothing on an APPROVED round that is not sound", () => {
    const unsound = `${table(FAILING)}\n\n${VERDICT}`;
    seed({ audit: audit(...[changes, changes, unsound, changes].map((body, i) => round(`Round ${i + 1} — slice A`, body))) });
    expect(of("C6")).toEqual(one("FAIL", "C6", /Round 4 — slice A" \(beyond 3 rounds/));
  });

  it("drops the escalation of a delivery once a round of it is approved", () => {
    const after = [escalate, undefined, changes, changes, changes, changes].map((body, i) => round(`Round ${i + 1} — slice A`, body));
    seed({ audit: audit(...after) });
    expect(of("C6")).toEqual(one("FAIL", "C6", /1 round\(s\) of AUDIT.md are not sound: "Round 6 — slice A" \(beyond 3 rounds/));
  });

  it("restarts the cited antagonist delegations at an approved round", () => {
    const numbers = ["002", "004", "006", "008"];
    const records = Object.assign({}, ...numbers.map((n) => pair(n, "antagonist")));
    const cited = numbers.map((n, i) => round(`Round 1 (delegation ${n})`, i === 1 ? undefined : changes));
    seed({ audit: audit(...cited), records });
    expect(of("C6")).toEqual(OK("C6"));
  });

  it("reads the delivery up to a colon or a parenthesis, and counts one number once", () => {
    const pairs = [1, 2, 3].flatMap((n) => [round(`Round ${n} — Slice A: the call (2026-01-0${n})`, changes), round(`Round ${n} - slice a: result`, changes)]);
    const dir = seed({ audit: audit(...pairs) });
    expect(of("C6")).toEqual(OK("C6"));
    writeFileSync(join(dir, "AUDIT.md"), audit(...pairs, round("Round 4 — slice A (again)")));
    expect(of("C6")).toEqual(one("FAIL", "C6", /Round 4 — slice A/));
  });

  it("counts the antagonist delegations a delivery cites, whatever its headings say", () => {
    const records = Object.assign({}, ...["002", "004", "006", "008"].map((n) => pair(n, "antagonist")), pair("009"));
    const cited = ["002", "004", "006", "008"].map((n, i) => round(`Round ${i === 0 ? 1 : 2} (delegation ${n})`, changes));
    const dir = seed({ audit: audit(...cited), records });
    expect(of("C6")).toEqual(one("FAIL", "C6", /delegation 008.*ESCALATE_TO_HUMAN/));
    // An executor delegation cited beside an antagonist one is not a round.
    writeFileSync(join(dir, "AUDIT.md"), audit(round("Round 1 (delegations 002, 009)", changes), round("Round 2 (delegations 004, 009)", changes), round("Round 3 (delegation 006)")));
    expect(of("C6")).toEqual(OK("C6"));
  });

  it.each(["APPROVED", "IMPLEMENTING", "VERIFYING", "DONE"])("fails status %s without an approved verdict", (status) => {
    seed({ status, audit: audit(round("Round 1", changes)) });
    expect(of("C6")).toEqual(one("FAIL", "C6", new RegExp(`${status}.*VERDICT: APPROVED`)));
  });

  it("fails that status when the last round of a delivery is not approved, whatever an earlier one says", () => {
    const later = [round("Round 1 — slice A"), round("Round 2 — slice A", escalate)];
    const dir = seed({ status: "DONE", audit: audit(...later) });
    expect(of("C6")).toEqual(one("FAIL", "C6", /DONE.*last round.*Round 2 — slice A/));
    writeFileSync(join(dir, "AUDIT.md"), audit(round("Round 1 — slice A"), round("Round 2 — slice B", changes)));
    expect(of("C6")).toEqual(one("FAIL", "C6", /DONE.*last round.*Round 2 — slice B/));
    writeFileSync(join(dir, "AUDIT.md"), audit(...later, round("Round 3 — slice A")));
    expect(of("C6")).toEqual(OK("C6"));
  });

  it("only warns on an old delivery whose last round is not approved", () => {
    seed({ from: "10", status: "DONE", audit: audit(round("Round 1 — slice A (delegation 008)", changes), round("Round 2 — slice B (delegation 010)")) });
    expect(of("C6")).toEqual(one("WARN", "C6", /DONE.*last round.*slice A/));
  });

  it("fails that status without AUDIT.md", () => {
    seed({ status: "DONE", audit: null });
    expect(of("C6")).toEqual(one("FAIL", "C6", /VERDICT: APPROVED/));
  });

  it("asks no approved verdict from an optional antagonist, but still judges the rounds", () => {
    const dir = seed({ status: "DONE", audit: audit() });
    config(false);
    expect(of("C6")).toEqual(OK("C6"));
    writeFileSync(join(dir, "AUDIT.md"), audit(round("Round 1", "prose")));
    expect(of("C6")).toEqual(one("FAIL", "C6", /Round 1/));
    config(true);
    expect(of("C6")).toEqual(one("FAIL", "C6", /Round 1.*DONE.*VERDICT: APPROVED/));
  });
});

describe("ticket check C11: every briefing has its result", () => {
  it("passes paired records", () => {
    seed({ records: { ...pair("001"), ...pair("002a", "antagonist"), "002a-antagonist-result.md": `${table()}\n${VERDICT}\n` } });
    expect(of("C11")).toEqual(OK("C11"));
  });

  it("does not take an empty result", () => {
    seed({ records: { "001-executor-brief.md": BRIEF, "001-executor-result.md": "", "002-executor-brief.md": BRIEF, "002-executor-result.md": " \n\n" } });
    expect(of("C11")).toEqual(one("FAIL", "C11", /001-executor, 002-executor/));
  });

  it("judges records whose names have capitals", () => {
    seed({ records: { "002-Executor-brief.md": "# brief\n", "003-Antagonist-brief.md": BRIEF, "003-Antagonist-Result.md": "no verdict\n" } });
    expect(of("C11")).toEqual(one("FAIL", "C11", /002-Executor$/));
    expect(of("C12")).toEqual(one("FAIL", "C12", /002-Executor-brief\.md/));
    expect(of("C13")).toEqual(one("FAIL", "C13", /003-Antagonist-Result\.md/));
  });

  it("fails a briefing without a result, on one line; a -blocked file is not one", () => {
    seed({ records: { "001-executor-brief.md": BRIEF, "002-executor-brief.md": BRIEF, "002-executor-blocked.md": "x\n" } });
    expect(of("C11")).toEqual(one("FAIL", "C11", /001-executor, 002-executor/));
  });
});

describe("ticket check C12: the sections of a briefing", () => {
  it("passes the seven in order, with others between them", () => {
    seed({ records: { "001-executor-brief.md": `${BRIEF.replace("## Task", "## Notes\n\n## Task")}\n## Appendix\n`, "001-executor-result.md": "x\n" } });
    expect(of("C12")).toEqual(OK("C12"));
  });

  it.each([
    ["one missing", BRIEF.replace("## Constraints", "## Limits"), /001-executor-brief\.md \(missing Constraints\)/],
    ["two swapped", BRIEF.replace("## Role", "## X").replace("## Task", "## Role").replace("## X", "## Task"), /001-executor-brief\.md \(out of order\)/],
    ["one only in a fence", BRIEF.replace("## Role", "```\n## Role\n```"), /missing Role/],
  ])("fails %s", (_name, text, why) => {
    seed({ records: { "001-executor-brief.md": text, "001-executor-result.md": "x\n" } });
    expect(of("C12")).toEqual(one("FAIL", "C12", why));
  });
});

describe("ticket check C13: the verdict of an antagonist result", () => {
  const records = (result: string) => ({ "001-antagonist-brief.md": BRIEF, "001-antagonist-result.md": result });

  it("passes the 9-criteria table and a VERDICT line", () => {
    seed({ records: records(`# result\n\n${table(FAILING)}\n\nVERDICT: CHANGES_REQUIRED\n`) });
    expect(of("C13")).toEqual(OK("C13"));
  });

  it.each([
    ["no table", `${VERDICT}\n`, /9 criteria/],
    ["no VERDICT line", `${table()}\n`, /VERDICT/],
    ["an unknown verdict", `${table()}\nVERDICT: REJECTED\n`, /VERDICT/],
  ])("fails %s", (_name, text, why) => {
    seed({ records: records(text) });
    expect(of("C13")).toEqual(one("FAIL", "C13", why));
  });
});

describe("ticket check C14: the orchestration plan of a ticket that delegated", () => {
  const audit = (p: Plan): string => `# Audit\n\n${plan(p)}`;
  /** The approved plan is committed, then the first briefing. */
  function ordered(p: Plan = {}, from?: string): string {
    const dir = seed({ audit: audit(p), ...(from === undefined ? {} : { from }) });
    commit("plan");
    write(dir, pair("001"));
    commit("delegation");
    return dir;
  }

  it("passes the six columns, a date and an approval committed before the first delegation", () => {
    ordered();
    expect(of("C14")).toEqual(one("OK", "C14", /who wrote the approval cannot be judged/));
  });

  it("accepts a date in the heading or in the decision", () => {
    const dir = ordered({ date: null, decision: "approved by the human on 2026-01-02" });
    expect(of("C14")).toEqual(OK("C14"));
    writeFileSync(join(dir, "AUDIT.md"), audit({ date: null }).replace("## Orchestration plan", "## Orchestration plan (2026-01-02)"));
    expect(of("C14")).toEqual(OK("C14"));
  });

  it("fails a missing column", () => {
    ordered({ columns: COLUMNS.filter((c) => c !== "Recommended model") });
    expect(of("C14")).toEqual(one("FAIL", "C14", /Recommended model/));
  });

  it("fails a plan without a date", () => {
    ordered({ date: null });
    expect(of("C14")).toEqual(one("FAIL", "C14", /no date/));
  });

  it("fails an approved plan committed after the first delegation", () => {
    const dir = seed({ audit: "# Audit\n", records: pair("001") });
    commit("delegation");
    writeFileSync(join(dir, "AUDIT.md"), audit({}));
    commit("plan");
    expect(of("C14")).toEqual(one("FAIL", "C14", /after the first delegation record/));
  });

  it("says the order cannot be judged when git does not show it", () => {
    seed({ records: pair("001") });
    expect(of("C14")).toEqual(one("OK", "C14", /before the first delegation record cannot be judged/));
    commit("both");
    expect(of("C14")).toEqual(one("OK", "C14", /before the first delegation record cannot be judged/));
  });

  it("adds nothing when D1 already reports there is no approved plan", () => {
    seed({ audit: "# Audit\n", records: pair("001") });
    expect(of("C14")).toEqual([]);
    expect(of("D1")).toEqual(one("FAIL", "D1", /no approved plan/));
  });
});

describe("ticket check: the checks_from cut-off", () => {
  const bad = (nnn: string): Record<string, string> => ({ [`${nnn}-antagonist-brief.md`]: "# brief\n", [`${nnn}-antagonist-result.md`]: "no verdict\n" });
  const unpaired = (nnn: string): Record<string, string> => ({ [`${nnn}-executor-brief.md`]: BRIEF });

  it("is WARN below the number and FAIL from it on, one line per check and level", () => {
    seed({ from: "10", records: { ...bad("008"), ...bad("009"), ...unpaired("003"), ...unpaired("010") } });
    expect(of("C11")).toEqual([...one("FAIL", "C11", /010-executor/), ...one("WARN", "C11", /below delegation 10.*003-executor/)]);
    expect(of("C12")).toEqual(one("WARN", "C12", /2 briefing.*008-antagonist-brief\.md/));
    expect(of("C13")).toEqual(one("WARN", "C13", /2 /));
  });

  it("caps the names of a WARN line", () => {
    seed({ from: "100", records: Object.assign({}, ...["001", "002", "003", "004", "005", "006", "007", "008"].map(unpaired)) });
    expect(of("C11")).toEqual(one("WARN", "C11", /8 .*005-executor and 3 more/));
  });

  it("is strict without the key", () => {
    seed({ records: bad("008") });
    expect(of("C12")).toEqual(one("FAIL", "C12", /008/));
    expect(of("C13")).toEqual(one("FAIL", "C13", /008/));
    expect(of("C0")).toEqual([]);
  });

  it.each(["", "abc", "0", "-3", "1.5"])("warns on checks_from %j and judges strictly", (value) => {
    seed({ from: value, records: unpaired("001") });
    expect(of("C0")).toEqual(one("WARN", "C0", /checks_from/));
    expect(of("C11")).toEqual(one("FAIL", "C11", /001-executor/));
  });

  it("makes a round old only when its heading cites delegations below the number", () => {
    const rounds = [round("Round 1 (delegation 008)", "x"), round("Round 1 — step 9, re-check (2026-12-12)", "x"), round("Round 1 (delegations 008, 010)", "x"), round("Round 1 — no citation", "x"), round("Round 1 — Phase 8c", "x")];
    seed({ from: "10", audit: `# Audit\n\n${rounds.join("\n")}` });
    const lines = of("C6");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(/^FAIL C6 .*3 round/);
    expect(lines[1]).toMatch(/^WARN C6 .*2 round/);
  });

  it("warns, not fails, on the missing approved verdict while every round is old", () => {
    const dir = seed({ from: "10", status: "VERIFYING", audit: `# Audit\n\n${round("Round 1 (delegation 008)", `${table(FAILING)}\n\nVERDICT: CHANGES_REQUIRED`)}` });
    expect(of("C6")).toEqual(one("WARN", "C6", /VERDICT: APPROVED/));
    writeFileSync(join(dir, "AUDIT.md"), `# Audit\n\n${round("Round 1 (delegation 010)", `${table(FAILING)}\n\nVERDICT: CHANGES_REQUIRED`)}`);
    expect(of("C6")).toEqual(one("FAIL", "C6", /VERDICT: APPROVED/));
    writeFileSync(join(dir, "AUDIT.md"), "# Audit\n");
    expect(of("C6")).toEqual(one("FAIL", "C6", /VERDICT: APPROVED/));
  });

  it("turns C14 and D1 into WARN while every record is below the number", () => {
    const dir = seed({ from: "10", audit: `# Audit\n\n${plan({ date: null })}`, records: pair("001") });
    expect(of("C14")).toEqual(one("WARN", "C14", /no date/));
    writeFileSync(join(dir, "AUDIT.md"), "# Audit\n");
    expect(of("D1")).toEqual(one("WARN", "D1", /no approved plan/));
    write(dir, pair("010"));
    expect(of("D1")).toEqual(one("FAIL", "D1", /no approved plan/));
    writeFileSync(join(dir, "AUDIT.md"), `# Audit\n\n${plan({ date: null })}`);
    expect(of("C14")).toEqual(one("FAIL", "C14", /no date/));
  });

  it("judges the order of the plan by the number of the first delegation", () => {
    const dir = seed({ from: "10", audit: "# Audit\n", records: pair("001") });
    commit("delegation");
    writeFileSync(join(dir, "AUDIT.md"), `# Audit\n\n${plan()}`);
    write(dir, pair("010"));
    commit("plan");
    expect(of("C14")).toEqual(one("WARN", "C14", /after the first delegation record/));
  });
});

describe("ticket check: records made from the delivered files", () => {
  it("a ticket made by init has no FAIL and only the WARN of its undeclared scope", () => {
    repo = makeTicketRepo();
    git(repo.project, "checkout", "-b", "feat/TKT-1");
    expect(ticket(repo.project, "init", "--ticket", "TKT-1", "--mode", "full").exitCode).toBe(0);
    commit("init");
    expect(check().filter((l) => /^(WARN|FAIL) C|check:/.test(l))).toEqual([expect.stringMatching(/^WARN C9 /), expect.stringMatching(/ 1 WARN, 0 FAIL$/)]);
  });

  it("the templates, filled in, are accepted", () => {
    const fill = (text: string): string =>
      text
        .replace(/<PASS \/ WARN \/ FAIL>/g, "PASS")
        .replace("## Round <N> — <analysis | implementation | verification>", "## Round 1 — analysis")
        .replace("VERDICT: <APPROVED | CHANGES_REQUIRED | ESCALATE_TO_HUMAN>", VERDICT)
        .replace("<executor / antagonist>", "executor")
        .replace("<YYYY-MM-DD>", "2026-01-02")
        .replace("<approved / not approved, by the human>", "approved by the human")
        .replace(/\| <(task|what the briefing delivers|cheapest model that can handle it|model|why)> /g, "| sonnet ");
    const audit = fill(readFileSync(join(RESOURCES, "AUDIT.md"), "utf8"));
    const brief = readFileSync(join(RESOURCES, "delegations", "briefing.md"), "utf8");
    const dir = seed({ status: "IMPLEMENTING", audit });
    commit("plan");
    write(dir, { "001-antagonist-brief.md": brief, "001-antagonist-result.md": audit.slice(audit.indexOf("## Round 1")) });
    cpSync(join(RESOURCES, "delegations", "000-README.md"), join(dir, "delegations", "000-README.md"));
    commit("delegation");
    expect(check().filter((l) => /^\w+ (C(6|1[1-4])|D1) /.test(l)).map((l) => l.split(" ").slice(0, 2).join(" "))).toEqual(["OK D1", "OK C6", "OK C11", "OK C12", "OK C13", "OK C14"]);
  });
});
