/** The wiki and repository checks of `ticket check`: C1 to C5 and C7 to C10 (ADR 0031). */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { appendFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { git, type TaskRepo } from "./task-fixtures";
import { indexText, makeTicketRepo, outLines, seedTicket, ticket } from "./ticket-fixtures";

/** The default forbidden pattern, in two parts so that the test lint of this repository does not match its own tests. */
const PATTERN = ["id", "test"].join("-");
const DEFAULT = `(?<![\\w-])${PATTERN}(?![\\w-])`;

let repo: TaskRepo;
let dir: string;
beforeEach(() => {
  repo = makeTicketRepo();
  dir = seedTicket(repo);
});
afterEach(() => repo.cleanup());

const put = (path: string, text: string): void => {
  mkdirSync(dirname(join(repo.project, path)), { recursive: true });
  writeFileSync(join(repo.project, path), text);
};
const page = (name: string, text: string): void => put(`docs/tickets/TKT-1/${name}`, text);
const read = (name: string): string => readFileSync(join(dir, name), "utf8");
const commit = (message: string): void => {
  git(repo.project, "add", "-A");
  git(repo.project, "commit", "-m", message);
};
const check = () => ticket(repo.project, "check", "--ticket", "TKT-1");
const of = (id: string): string[] => outLines(check()).filter((l) => l.split(" ")[1] === id);
const only = (id: string): string => {
  const lines = of(id);
  expect(lines).toHaveLength(1);
  return lines[0]!;
};
const linked = (extra: string): void => page("INDEX.md", `${indexText("TKT-1", "full", "DRAFT")}${extra}\n`);

describe("C1 structure", () => {
  it("is OK with every page of the template", () => {
    expect(only("C1")).toMatch(/^OK C1 /);
  });

  it("FAILs naming each missing page, adr/000-index.md included", () => {
    rmSync(join(dir, "METHODOLOGY.md"));
    rmSync(join(dir, "adr", "000-index.md"));
    expect(only("C1")).toMatch(/^FAIL C1 missing pages: METHODOLOGY\.md, adr\/000-index\.md/);
    expect(check().exitCode).toBe(1);
  });

  it("is not checked without the template folder", () => {
    rmSync(join(repo.project, "docs", "tickets", "_template"), { recursive: true });
    expect(only("C1")).toMatch(/^WARN C1 not checked: .*_template/);
  });
});

describe("C2 status", () => {
  it("accepts each status, with or without quotes and a comment", () => {
    for (const status of ["DRAFT", "ANALYSIS", "APPROVED", "IMPLEMENTING", "VERIFYING", "DONE", "BLOCKED", '"DONE"', "DRAFT # a comment"]) {
      page("INDEX.md", indexText("TKT-1", "full", status));
      expect(only("C2"), status).toMatch(/^OK C2 /);
    }
  });

  it("FAILs on an unknown or absent status and on a front matter that is not valid", () => {
    for (const [index, expected] of [
      [indexText("TKT-1", "full", "REVIEW"), /^FAIL C2 .*REVIEW.*DRAFT/],
      [indexText("TKT-1", "full", "done"), /^FAIL C2 .*done/],
      ["---\nticket: TKT-1\nmode: full\n---\n", /^FAIL C2 .*no status/],
      ["text\n", /^FAIL C2 .*front matter/],
    ] as const) {
      page("INDEX.md", index);
      expect(only("C2"), index).toMatch(expected);
    }
  });
});

describe("C3 links of INDEX.md", () => {
  it("resolves files, folders, anchors and definitions; URLs, code and comments are not links", () => {
    linked("[a](delegations/) [b](OVERVIEW.md#goal) [c](#here) [d](https://example.com/x.md) [e](mailto:a@example.com) [f](<QUESTIONS.md> \"title\")");
    appendFileSync(join(dir, "INDEX.md"), "`[g](NOPE.md)`\n<!-- [h](NOPE.md) -->\n```\n[i](NOPE.md)\n```\n[ref]: REFERENCES.md\n[j](/docs/tickets/TKT-1/AUDIT.md)\n");
    expect(only("C3")).toMatch(/^OK C3 /);
  });

  it("reads no link in an indented code block or in a code span of several lines", () => {
    linked("\ntext\n\n    [a](NOPE.md)\n\n\t[b](NOPE.md)\n    [c](NOPE.md)\n\nuse `the form\n[d](NOPE.md)` here");
    expect(only("C3")).toMatch(/^OK C3 /);
  });

  it("still reads a link indented under a list item, and one between two unmatched backticks of different blocks", () => {
    linked("\n- item\n\n    [a](A.md)\n\nwords\n    [b](B.md)\n\n| ` | x |\n| [c](C.md) ` | y |\n\none ` tick\n\n[d](D.md) and ` another");
    expect(only("C3")).toBe("FAIL C3 INDEX.md: links that do not resolve: A.md, B.md, C.md, D.md");
  });

  it("FAILs naming each link that does not resolve", () => {
    linked("[a](NOPE.md) ![b](img/none.png)\n\n[ref]: gone/GONE.md");
    expect(only("C3")).toBe("FAIL C3 INDEX.md: links that do not resolve: NOPE.md, img/none.png, gone/GONE.md");
  });
});

const adr = (name: string, ticketId = "TKT-1"): void =>
  put(`docs/adr/${name}`, `---\nticket: ${ticketId}\nstatus: ACCEPTED\n---\n\n# ADR\n`);
const rows = (...lines: string[]): void =>
  page("adr/000-index.md", ["# Decisions", "", "| ID | Title | Status | Scope/Component | Link |", "|---|---|---|---|---|", ...lines, ""].join("\n"));
const row = (name: string, status = "ACCEPTED", link = `../../../adr/${name}`): string => `| 1 | t | ${status} | s | [ADR](${link}) |`;

describe("C4 ADR index", () => {
  it("is OK with no ADR, and with a row for each ADR of the ticket in any of the four statuses", () => {
    expect(only("C4")).toMatch(/^OK C4 /);
    adr("0001-a.md");
    adr("0002-b.md");
    adr("0003-c.md");
    adr("0004-d.md");
    adr("0005-other.md", "OTHER-9");
    rows(row("0001-a.md", "PROPOSED"), row("0002-b.md"), row("0003-c.md", "SUPERSEDED"), row("0004-d.md", "**REJECTED**"));
    expect(only("C4")).toMatch(/^OK C4 /);
  });

  it("FAILs on an ADR of the ticket without a row", () => {
    adr("0001-a.md");
    expect(only("C4")).toMatch(/^FAIL C4 .*docs\/adr\/0001-a\.md has no row/);
  });

  it("FAILs on a template-made ADR the branch of the ticket added without a row", () => {
    git(repo.project, "checkout", "-q", "-b", "feat/TKT-1");
    const template = readFileSync(join(__dirname, "..", "resources", "templates", "adr", "0001-decision-template.md"), "utf8");
    put("docs/adr/0001-made.md", template);
    expect(only("C4")).toMatch(/^FAIL C4 .*docs\/adr\/0001-made\.md has no row/);
    commit("adr");
    expect(only("C4")).toMatch(/^FAIL C4 .*docs\/adr\/0001-made\.md has no row/);
    rows(row("0001-made.md", "PROPOSED"));
    expect(only("C4")).toMatch(/^OK C4 /);
  });

  it("takes no ADR of another ticket, or of the default branch, for the ticket's", () => {
    put("docs/adr/0001-before.md", "# before\n");
    commit("on main");
    git(repo.project, "checkout", "-q", "-b", "feat/TKT-1");
    appendFileSync(join(repo.project, "docs/adr/0001-before.md"), "changed\n");
    adr("0002-other.md", "OTHER-9");
    put("docs/adr/README.md", "# index\n");
    expect(only("C4")).toMatch(/^OK C4 /);
    git(repo.project, "checkout", "-q", "-b", "feat/OTHER-9");
    put("docs/adr/0003-elsewhere.md", "# elsewhere\n");
    expect(only("C4")).toMatch(/^OK C4 /);
  });

  it("FAILs on a row that does not resolve to an ADR file and on an unknown status", () => {
    adr("0001-a.md");
    for (const [line, expected] of [
      [row("0009-none.md"), /000-index\.md:6 \(.*0009-none\.md\) does not resolve to a file in docs\/adr/],
      [row("x", "ACCEPTED", "../OVERVIEW.md"), /does not resolve to a file in docs\/adr/],
      ["| 1 | t | ACCEPTED | s | none |", /000-index\.md:6 has no link/],
      [row("0001-a.md", "DONE"), /000-index\.md:6 has status "DONE", expected PROPOSED, ACCEPTED, SUPERSEDED or REJECTED/],
    ] as const) {
      rows(row("0001-a.md"), line);
      const found = only("C4");
      expect(found, line).toMatch(/^FAIL C4 /);
      expect(found, line).toMatch(expected);
    }
  });

  it("is not checked without the index", () => {
    rmSync(join(dir, "adr", "000-index.md"));
    expect(only("C4")).toMatch(/^WARN C4 not checked: /);
  });
});

/** The example block of the delivered template, with its placeholders replaced. */
function templateFinding(): string {
  const template = readFileSync(join(__dirname, "..", "resources", "templates", "FINDINGS.md"), "utf8");
  const block = /```markdown\n([\s\S]*?)```/.exec(template)![1]!;
  return block
    .replace("F-<NN> — <title>", "F-01 — a title")
    .replace("<type>", "BLOCKER")
    .replace("<below, in full>", "the command printed 1")
    .replace("<Yes / No>", "No")
    .replace("<Pre-merge / Post-merge follow-up>", "Pre-merge")
    .replace("<what to do>", "fix it");
}
const findings = (body: string): void => page("FINDINGS.md", `# Findings\n\n## Findings\n\n${body}\n`);

describe("C5 findings", () => {
  it("is OK on the delivered page, on the template's block filled in and in the list form", () => {
    expect(only("C5")).toMatch(/^OK C5 /);
    findings(templateFinding());
    expect(only("C5")).toMatch(/^OK C5 /);
    findings("### F-02\n\n- **Type:** FOLLOW-UP\n- **Evidence:**\n\n```\nout\n```\n- **New ticket needed?** No\n- **Before/after merge:** after.");
    expect(only("C5")).toMatch(/^OK C5 /);
  });

  it("sees a finding under a level-2 heading, and takes its level-3 headings as its parts", () => {
    findings("## F-01 — bare");
    expect(only("C5")).toMatch(/^FAIL C5 1 finding\(s\).*F-01 — bare \(lacks type/);
    findings(`${templateFinding().replace("### F-01", "## F-01")}\n### Detail\n\nwords`);
    expect(only("C5")).toMatch(/^OK C5 1 finding/);
    findings("## F-02 — split\n\n- **Type:** FOLLOW-UP\n\n### Detail\n\n- **Evidence:** out\n- **New ticket needed?** No\n- **Before/after merge:** after.");
    expect(only("C5")).toMatch(/^OK C5 1 finding/);
  });

  it("FAILs naming the finding and what it lacks", () => {
    findings(`${templateFinding()}\n### F-02 — bare\n\n- **Type:** FOLLOW-UP\n- **Evidence:**\n- **New ticket needed?** <Yes / No>\n`);
    expect(only("C5")).toBe("FAIL C5 1 finding(s) without a field of the contract: F-02 — bare (lacks evidence, new ticket, before or after the merge)");
  });

  it("FAILs on the template's block left as it is", () => {
    const template = readFileSync(join(__dirname, "..", "resources", "templates", "FINDINGS.md"), "utf8");
    findings(/```markdown\n([\s\S]*?)```/.exec(template)![1]!);
    expect(only("C5")).toMatch(/^FAIL C5 .*lacks type, evidence, new ticket, before or after the merge/);
  });

  it("is a WARN with checks_from, and a FAIL with a value that is not valid", () => {
    findings("### F-03\n\nwords");
    page("INDEX.md", indexText("TKT-1").replace("updated:", "checks_from: 5\nupdated:"));
    expect(only("C5")).toMatch(/^WARN C5 1 finding\(s\)/);
    page("INDEX.md", indexText("TKT-1").replace("updated:", "checks_from: x\nupdated:"));
    expect(only("C5")).toMatch(/^FAIL C5 /);
  });
});

describe("C7 LOGBOOK.md is append-only", () => {
  it("is OK unchanged, appended to, and not yet committed", () => {
    expect(only("C7")).toMatch(/^OK C7 /);
    appendFileSync(join(dir, "LOGBOOK.md"), "\n## 2026-01-02 - more\n\n- Records: none: x\n");
    expect(only("C7")).toMatch(/^OK C7 /);
    git(repo.project, "rm", "--cached", "docs/tickets/TKT-1/LOGBOOK.md");
    git(repo.project, "commit", "-m", "untrack");
    expect(only("C7")).toMatch(/^OK C7 /);
  });

  it("is OK when the line endings become CRLF", () => {
    page("LOGBOOK.md", read("LOGBOOK.md").replace(/\n/g, "\r\n"));
    expect(only("C7")).toMatch(/^OK C7 /);
  });

  it("FAILs on a line removed, changed or inserted before the end, and on the file removed", () => {
    const committed = read("LOGBOOK.md");
    for (const [what, text] of [
      ["removed", committed.replace("work\n", "")],
      ["changed", committed.replace("work", "other")],
      ["inserted", committed.replace("work\n", "new\nwork\n")],
      ["emptied", ""],
    ] as const) {
      page("LOGBOOK.md", text);
      expect(only("C7"), what).toMatch(/^FAIL C7 LOGBOOK\.md:\d+ differs from HEAD/);
    }
    rmSync(join(dir, "LOGBOOK.md"));
    expect(only("C7")).toMatch(/^FAIL C7 LOGBOOK\.md is in HEAD and is not a readable file/);
  });
});

const config = (yaml: string): void => put(".maestro/config.yaml", yaml);

describe("C8 test lint", () => {
  it("is OK without a match, and does not read other paths or ignored files", () => {
    put("tests/a.test.ts", "const id = 1;\n");
    put("src/a.ts", `"${PATTERN}"\n`);
    put(".gitignore", "tests/ignored.ts\n");
    put("tests/ignored.ts", PATTERN);
    expect(only("C8")).toMatch(/^OK C8 /);
  });

  it("matches the default pattern only as a whole token", () => {
    put("tests/a.test.ts", `import x from "./gr${PATTERN}ing";\nconst a = "${PATTERN}s";\nconst b = "uu${PATTERN}";\nconst c = "${PATTERN}-2";\n`);
    expect(only("C8")).toMatch(/^OK C8 /);
    put("tests/b.test.ts", `expect(x).toBe('${PATTERN}');\n`);
    expect(only("C8")).toMatch(/^FAIL C8 1 forbidden pattern\(s\) in test files: tests\/b\.test\.ts:1 /);
  });

  it("keeps the meaning of a configured pattern", () => {
    config(`workflow:\n  test_lint:\n    forbidden_patterns: ["${PATTERN}"]\n`);
    put("tests/a.test.ts", `import x from "./gr${PATTERN}ing";\n`);
    expect(only("C8")).toMatch(/^FAIL C8 /);
  });

  it("FAILs naming the file, the line and the pattern", () => {
    for (const path of ["tests/deep/a.ts", "test/b.ts", "src/c.test.ts", "d.spec.js"]) put(path, `ok\nconst x = "${PATTERN}";\n`);
    const line = only("C8");
    expect(line).toMatch(/^FAIL C8 /);
    for (const path of ["tests/deep/a.ts:2", "test/b.ts:2", "src/c.test.ts:2", "d.spec.js:2"]) expect(line).toContain(`${path} (${DEFAULT})`);
  });

  it("follows the configured patterns and paths", () => {
    config('workflow:\n  test_lint:\n    forbidden_patterns: ["f[o]{2}"]\n    paths: ["checks/*.{js,ts}"]\n');
    put("tests/a.ts", `foo ${PATTERN}\n`);
    put("checks/deeper/a.ts", "foo\n");
    expect(only("C8")).toMatch(/^OK C8 /);
    put("checks/a.ts", "foo\n");
    expect(only("C8")).toBe("FAIL C8 1 forbidden pattern(s) in test files: checks/a.ts:1 (f[o]{2})");
  });

  it("WARNs on a value that is refused and uses the default", () => {
    config('workflow:\n  test_lint:\n    forbidden_patterns: ["("]\n');
    put("tests/a.ts", PATTERN);
    const lines = of("C8");
    expect(lines[0]).toMatch(/^WARN C8 .*forbidden_patterns/);
    expect(lines[1]).toMatch(/^FAIL C8 /);
  });
});

const overview = (scope: string): void => page("OVERVIEW.md", `# Overview\n\n${scope}\n\n## Non-scope\n\n- \`other/**\`\n`);

describe("C9 scope", () => {
  beforeEach(() => {
    git(repo.project, "checkout", "-b", "feat/TKT-1");
  });

  it("is OK when every changed file is in a glob or in the ticket folder", () => {
    overview("## Scope\n\n- `src/**`: the code\n- `README.md`, `*.json`\n- `how-to/`");
    for (const path of ["src/a/b.ts", "README.md", "package.json", "how-to/a.md"]) put(path, "x\n");
    commit("work");
    put("src/untracked.ts", "x\n");
    expect(only("C9")).toMatch(/^OK C9 /);
  });

  it("WARNs on committed, uncommitted and untracked files outside the scope", () => {
    put("tracked.txt", "a\n");
    commit("before the scope");
    git(repo.project, "checkout", "main");
    git(repo.project, "merge", "--ff-only", "feat/TKT-1");
    git(repo.project, "checkout", "feat/TKT-1");
    overview("## Scope\n\n- `src/*`");
    put("lib/committed.ts", "x\n");
    put("src/deep/no.ts", "x\n");
    commit("work");
    put("tracked.txt", "b\n");
    put("untracked.txt", "x\n");
    put("other/x.ts", "x\n");
    const line = only("C9");
    expect(line).toMatch(/^WARN C9 5 changed file\(s\) outside the scope of OVERVIEW\.md: /);
    for (const path of ["lib/committed.ts", "src/deep/no.ts", "tracked.txt", "untracked.txt", "other/x.ts"]) expect(line).toContain(path);
    expect(check().exitCode).toBe(0);
  });

  it("WARNs once without the section or without a glob in it", () => {
    overview("## Goal\n\ntext");
    expect(only("C9")).toBe("WARN C9 OVERVIEW.md has no `## Scope` section with globs between backticks; changed files are not judged");
    overview("## Scope\n\n- <in scope>");
    expect(only("C9")).toMatch(/^WARN C9 OVERVIEW\.md has no/);
    rmSync(join(dir, "OVERVIEW.md"));
    expect(only("C9")).toMatch(/^WARN C9 OVERVIEW\.md has no/);
  });
});

describe("C10 pages listed in INDEX.md", () => {
  it("is OK when every page is linked; the delegation records go with their folder", () => {
    page("delegations/001-executor-brief.md", "x\n");
    page("baseline.txt", "x\n");
    expect(only("C10")).toMatch(/^OK C10 /);
    page("INDEX.md", indexText("TKT-1", "full", "DRAFT").replace("(delegations/000-README.md)", "(delegations/)"));
    expect(only("C10")).toMatch(/^OK C10 /);
  });

  it("FAILs naming each page that is not linked, an extra one in a subfolder included", () => {
    page("NOTES.md", "x\n");
    page("notes/deep.md", "x\n");
    page("adr/0001-local.md", "x\n");
    expect(only("C10")).toBe("FAIL C10 pages INDEX.md does not link: NOTES.md, adr/0001-local.md, notes/deep.md");
  });

  it("FAILs on the delegation records when INDEX.md links neither the folder nor its index", () => {
    page("delegations/001-executor-brief.md", "x\n");
    page("INDEX.md", indexText("TKT-1", "full", "DRAFT").replace("(delegations/000-README.md)", "(#d)"));
    expect(only("C10")).toContain("delegations/001-executor-brief.md");
  });
});

describe("a ticket made by init", () => {
  it("has no FAIL from a template delivered before NEXT-SESSION.md was listed, and leaves that template as it is", () => {
    rmSync(dir, { recursive: true });
    const path = join(repo.project, "docs/tickets/_template/INDEX.md");
    const old = `${readFileSync(path, "utf8").split("\n").filter((l) => !l.includes("(NEXT-SESSION.md)")).join("\n")}\nmy own note\n`;
    writeFileSync(path, old);
    commit("old template");
    expect(ticket(repo.project, "init", "--ticket", "TKT-1", "--mode", "full").exitCode).toBe(0);
    expect(outLines(check()).filter((l) => /^FAIL /.test(l))).toEqual([]);
    expect(readFileSync(path, "utf8")).toBe(old);
    const made = read("INDEX.md").split("\n");
    const row = made.findIndex((l) => l.includes("(NEXT-SESSION.md)"));
    expect(made[row - 1]).toContain("(delegations/000-README.md)");
  });

  it("has no FAIL and only the WARN of the scope it has not declared", () => {
    rmSync(dir, { recursive: true });
    commit("drop the seed");
    expect(ticket(repo.project, "init", "--ticket", "TKT-1", "--mode", "full").exitCode).toBe(0);
    const lines = outLines(check());
    expect(lines.filter((l) => /^(WARN|FAIL) /.test(l))).toEqual([expect.stringMatching(/^WARN C9 /)]);
    expect(check().exitCode).toBe(0);
  });
});
