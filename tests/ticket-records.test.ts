import { afterEach, describe, expect, it } from "vitest";
import { appendFileSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { type TaskRepo } from "./task-fixtures";
import { ID, indexText, makeTicketRepo, outLines, seedTicket, ticket } from "./ticket-fixtures";

let repo: TaskRepo;
afterEach(() => repo?.cleanup());

const put = (path: string, text: string): void => {
  mkdirSync(dirname(join(repo.project, path)), { recursive: true });
  writeFileSync(join(repo.project, path), text);
};
const check = () => ticket(repo.project, "check", "--ticket", ID);
const step = (r: { output: string }, id: string): string[] => outLines(r).filter((l) => l.split(" ")[1] === id);
const ok = (id: string) => [expect.stringMatching(new RegExp(`^OK ${id} `))];
const entry = (date: string, ...lines: string[]): string => `## ${date} — work\n\n${lines.join("\n")}\n\n`;
const logbook = (...entries: string[]): string => `# Logbook\n\n${entries.join("")}`;
const front = (values: Record<string, string>): string => `---\n${Object.entries(values).map(([k, v]) => `${k}: ${v}`).join("\n")}\n---\n\n# Title\n`;
const seed = (s: Parameters<typeof seedTicket>[1] = {}): void => {
  repo = makeTicketRepo();
  seedTicket(repo, s);
};
const delivered = (name: string): string => readFileSync(join(__dirname, "..", "resources", "templates", name), "utf8");
/** An ADR copied from the delivered template (no front matter), with `body` written in its Context. */
const adr = (body = ""): string =>
  delivered("adr/0001-decision-template.md")
    .replace("# <NNNN>. <title of one decision>", "# 0001. a decision")
    .replace("<the specific problem of this decision, not that of the whole ticket>", `the problem\n\n${body}`);
const INDEX_PATH = `docs/tickets/${ID}/adr/000-index.md`;
/** The delivered ADR index of the ticket, with one row per linked ADR file name. */
const adrIndex = (...names: string[]): string =>
  delivered("adr/000-index.md") + names.map((n) => `| 1 | a | PROPOSED | x | [ADR](../../../adr/${n}) |\n`).join("");

describe("ticket check L2: the last LOGBOOK.md entry has a Records line", () => {
  const l2 = (text: string): string[] => {
    seed({ logbook: text });
    return step(check(), "L2");
  };
  const warned = [expect.stringMatching(/^WARN L2 LOGBOOK\.md:\d+: .*`- Records: <path>, <path>`.*`- Records: none: <reason>`/)];

  it.each([
    ["no line", "did things"],
    ["an empty value", "- Records:"],
    ["none without a reason", "- Records: none:"],
    ["a bare none", "- Records: none"],
    ["a placeholder reason", "- Records: none: <reason>"],
    ["a placeholder path", "- Records: <path>, <path>"],
    ["a sentence instead of paths", "- Records: nothing at all"],
    ["an absolute path", "- Records: /etc/hosts"],
    ["a path leaving the repository", "- Records: ../x.md"],
    ["the word nothing", "- Records: nothing"],
    ["n/a", "- Records: n/a"],
    ["the word pending", "- Records: pending"],
    ["a file that is not there", "- Records: docs/gone.md"],
    ["a folder", "- Records: docs/tickets"],
    ["one of two files missing", "- Records: docs/tickets/TKT-1/INDEX.md, docs/gone.md"],
    ["a line inside a fence", "```text\n- Records: none: fenced\n```"],
  ])("WARNs on %s and keeps exit 0", (_, line) => {
    expect(l2(logbook(entry("2026-01-01", line)))).toEqual(warned);
    expect(check().exitCode).toBe(0);
  });

  it.each([
    ["a path", "- Records: docs/tickets/TKT-1/INDEX.md"],
    ["two paths in backticks", "- Records: `docs/tickets/TKT-1/INDEX.md`, `docs/tickets/TKT-1/LOGBOOK.md`"],
    ["none with a reason", "- Records: none: only a rerun"],
  ])("is OK with %s", (_, line) => {
    expect(l2(logbook(entry("2026-01-01", line)))).toEqual(ok("L2"));
  });

  it("requires it of the last entry only, a later undated section aside", () => {
    const text = logbook(entry("2026-01-01", "old, no field"), entry("2026-01-02", "- Records: none: x"), "## Delivery checklist\n\n- [x] a — b\n");
    expect(l2(text)).toEqual(ok("L2"));
    expect(step(check(), "L3")).toEqual(ok("L3"));
  });

  it("WARNs when only an older entry has it, naming the line of the last one", () => {
    expect(l2(logbook(entry("2026-01-01", "- Records: none: x"), entry("2026-01-02", "no field")))).toEqual([expect.stringMatching(/^WARN L2 LOGBOOK\.md:7: /)]);
  });

  it("is OK without any dated entry, and not checked without the logbook", () => {
    expect(l2("# Logbook\n")).toEqual(ok("L2"));
    repo.cleanup();
    seed({ logbook: null });
    expect(step(check(), "L2")).toEqual([expect.stringMatching(/^WARN L2 not checked: /)]);
    expect(step(check(), "L3")).toEqual([expect.stringMatching(/^WARN L3 not checked: /)]);
  });
});

describe("ticket check L3: the paths of the last dated entry exist", () => {
  it("WARNs for each missing path of the last entry, once, naming the file and the line", () => {
    seed({ logbook: logbook(entry("2026-01-01", "- Records: docs/gone.md, docs/tickets/TKT-1/INDEX.md, `docs/gone.md`, docs/also-gone.md")) });
    expect(step(check(), "L3")).toEqual([
      expect.stringMatching(/^WARN L3 LOGBOOK\.md:5: .*docs\/gone\.md.*does not exist.*create/),
      expect.stringMatching(/^WARN L3 LOGBOOK\.md:5: .*docs\/also-gone\.md.*does not exist/),
    ]);
    expect(check().exitCode).toBe(0);
  });

  it("does not judge an older entry, whose file was moved since", () => {
    seed({ logbook: logbook(entry("2026-01-01", "- Records: docs/gone.md"), entry("2026-01-02", "- Records: docs/tickets/TKT-1/INDEX.md")) });
    const r = check();
    expect(step(r, "L3")).toEqual(ok("L3"));
    expect(step(r, "L2")).toEqual(ok("L2"));
  });

  it("is OK when the last entry has none", () => {
    seed({ logbook: logbook(entry("2026-01-01", "- Records: docs/gone.md"), entry("2026-01-02", "- Records: none: docs/gone.md was not made")) });
    expect(step(check(), "L3")).toEqual(ok("L3"));
  });

  it("reads the Records line below a ## subheading of the entry as before: not part of it", () => {
    seed({ logbook: logbook(entry("2026-01-01", "text", "## Notes", "- Records: none: below a subheading")) });
    expect(step(check(), "L2")).toEqual([expect.stringMatching(/^WARN L2 /)]);
  });
});

describe("ticket check L2 and L3: the last Records line of an entry is the one judged", () => {
  const LOG = `docs/tickets/${ID}/LOGBOOK.md`;
  const append = (line: string): void => appendFileSync(join(repo.project, LOG), `${line}\n`);
  const both = (): string[] => {
    const r = check();
    return [...step(r, "L2"), ...step(r, "L3")];
  };
  const fine = [...ok("L2"), ...ok("L3")];

  it("clears an invalid path when a new line is appended to the same entry", () => {
    seed({ logbook: "# Logbook\n\n## 2026-01-01 — work\n\n- Records: docs/gone.md\n" });
    expect(both()).not.toEqual(fine);
    append("- Records: docs/tickets/TKT-1/INDEX.md");
    expect(both()).toEqual(fine);
  });

  it("clears a moved path when the new one is appended to the same entry", () => {
    seed({ logbook: "# Logbook\n\n## 2026-01-01 — work\n\n- Records: docs/a.md\n" });
    put("docs/a.md", "# A\n");
    expect(both()).toEqual(fine);
    renameSync(join(repo.project, "docs/a.md"), join(repo.project, "docs/b.md"));
    expect(both()).not.toEqual(fine);
    append("- Records: docs/b.md");
    expect(both()).toEqual(fine);
  });

  it("WARNs when the last line is invalid, whatever an earlier one said", () => {
    seed({ logbook: logbook(entry("2026-01-01", "- Records: none: x", "- Records: nothing")) });
    expect(step(check(), "L2")).toEqual([expect.stringMatching(/^WARN L2 LOGBOOK\.md:3: .*new .*Records.*line/)]);
  });
});

describe("ticket check L2 and L3: a Markdown link or a path with an anchor in Records", () => {
  const INDEX = `docs/tickets/${ID}/INDEX.md`;
  const run = (line: string): string[] => {
    seed({ logbook: logbook(entry("2026-01-01", line)) });
    const r = check();
    return [...step(r, "L2"), ...step(r, "L3")];
  };

  it.each([
    ["a link", `- Records: [the index](${INDEX})`],
    ["a link from the repository root", `- Records: [the index](/${INDEX}).`],
    ["two links with a comma in a title", `- Records: [a, b](${INDEX}), [c](docs/tickets/TKT-1/LOGBOOK.md#top "t")`],
    ["a path with an anchor", `- Records: ${INDEX}#section-1`],
    ["a link with an anchor, beside a path", `- Records: [x](<${INDEX}#a>), \`docs/tickets/TKT-1/LOGBOOK.md#b\``],
  ])("is OK with %s", (_, line) => {
    expect(run(line)).toEqual([...ok("L2"), ...ok("L3")]);
  });

  it("checks the target of a link and the file before the anchor", () => {
    expect(run("- Records: [x](docs/gone.md), docs/also-gone.md#a")).toEqual([
      expect.stringMatching(/^WARN L2 /),
      expect.stringMatching(/^WARN L3 .*lists docs\/gone\.md,/),
      expect.stringMatching(/^WARN L3 .*lists docs\/also-gone\.md,/),
    ]);
  });

  it.each([
    ["only an anchor", "- Records: #section"],
    ["an empty link target", "- Records: [x]()"],
    ["a link inside a sentence", `- Records: see [x](${INDEX})`],
    ["an absolute path that is not a link", `- Records: /${INDEX}`],
  ])("WARNs on %s", (_, line) => {
    expect(run(line)[0]).toMatch(/^WARN L2 /);
  });
});

const RFC = "docs/rfcs/a.md";
const DISCUSSION = "docs/discussions/2026-01-01-b.md";

describe("ticket check K1: an ADR of the ticket cites its origin", () => {
  const k1 = (files: Record<string, string>): string[] => {
    seed();
    for (const [path, text] of Object.entries(files)) put(path, text);
    return step(check(), "K1");
  };
  const linked = (body: string, more: Record<string, string> = {}): string[] =>
    k1({ [INDEX_PATH]: adrIndex("0001-a.md"), "docs/adr/0001-a.md": adr(body), [RFC]: "# A\n", [DISCUSSION]: "# B\n", ...more });
  const warned = [expect.stringMatching(/^WARN K1 docs\/adr\/0001-a\.md .*link.*docs\/rfcs\/.*docs\/discussions\//)];

  it("WARNs on a template ADR that the ticket index links and that cites no origin", () => {
    expect(linked("text about `rfcs/` and discussions/README.md")).toEqual(warned);
  });

  it.each([
    ["a relative link to an RFC", "[rfc](../rfcs/a.md#proposal)"],
    ["a repository path to a discussion", "Origin: docs/discussions/2026-01-01-b.md."],
    ["a path from the docs root", "Origin: `rfcs/a.md`"],
    ["a reference link", "[rfc]\n\n[rfc]: ../rfcs/a.md"],
    ["a link from the repository root", "[rfc](/docs/rfcs/a.md)"],
    ["a written path from the repository root", "Origin: /docs/discussions/2026-01-01-b.md."],
  ])("is OK with %s", (_, body) => {
    expect(linked(body)).toEqual(ok("K1"));
  });

  it.each([
    ["a file that does not exist", "[rfc](../rfcs/missing.md)"],
    ["a written path to a missing file", "Origin: docs/discussions/missing.md"],
    ["an HTML comment", "<!-- [rfc](../rfcs/a.md) -->"],
    ["a comment opened in the middle of a line", "text <!-- see\ndocs/rfcs/a.md\n-->"],
    ["a code fence", "```text\ndocs/rfcs/a.md\n```"],
    ["a URL", "[rfc](https://example.com/org/repo/blob/main/docs/rfcs/a.md)"],
    ["a URL whose host is the docs folder", "http://docs/rfcs/a.md"],
  ])("WARNs when the origin is %s", (_, body) => {
    expect(linked(body)).toEqual(warned);
  });

  it.each([
    ["an inline link from the repository root with a slash", "[ADR](/docs/adr/0001-a.md)"],
    ["an inline link from the repository root", "[ADR](docs/adr/0001-a.md#context)"],
    ["a reference link from the repository root", "[ADR]\n\n[ADR]: /docs/adr/0001-a.md"],
  ])("takes an ADR the index links with %s", (_, link) => {
    expect(k1({ [INDEX_PATH]: `${delivered("adr/000-index.md")}\n${link}\n`, "docs/adr/0001-a.md": adr() })).toEqual(warned);
  });

  it("reads CRLF front matter like LF", () => {
    const text = `---\r\nticket: ${ID}\r\n---\r\n\r\n${adr().replace(/\n/g, "\r\n")}`;
    expect(k1({ "docs/adr/0001-a.md": text })).toEqual(warned);
  });

  it("takes the ADRs the index links or whose front matter names the ticket, and no other", () => {
    const r = k1({
      [INDEX_PATH]: adrIndex("0001-a.md") + "<!-- [no](../../../adr/0004-d.md) -->\n```text\n[no](../../../adr/0004-d.md)\n```\n",
      "docs/adr/0001-a.md": adr(),
      "docs/adr/0002-b.md": `${front({ ticket: `"${ID}"` })}none\n`,
      "docs/adr/0003-c.md": `${front({ ticket: "OTHER-1" })}none\n`,
      "docs/adr/0004-d.md": adr(),
    });
    expect(r.map((l) => l.split(" ")[2])).toEqual(["docs/adr/0001-a.md", "docs/adr/0002-b.md"]);
  });

  describe("from the number of workflow.docs.adr_origin_from", () => {
    const from = (value: string): string => `workflow:\n  docs:\n    adr_origin_from: ${value}\n`;

    it("ignores a lower number, and checks that number, higher ones and a file without one", () => {
      const names = ["0027-old.md", "0028-first.md", "0100-later.md", "unnumbered.md"];
      const r = k1({
        ".maestro/config.yaml": from("28"),
        [INDEX_PATH]: adrIndex(...names),
        ...Object.fromEntries(names.map((n) => [`docs/adr/${n}`, adr()])),
      });
      expect(r.map((l) => l.split(" ")[2])).toEqual(["docs/adr/0028-first.md", "docs/adr/0100-later.md", "docs/adr/unnumbered.md"]);
    });

    it.each(["0", "-1", "2.5", '"28"', "all", ""])("reports the invalid value %s and checks every ADR", (value) => {
      const r = k1({ ".maestro/config.yaml": from(value), [INDEX_PATH]: adrIndex("0001-a.md"), "docs/adr/0001-a.md": adr() });
      expect(r).toEqual([
        expect.stringMatching(/^WARN K1 \.maestro\/config\.yaml: workflow\.docs\.adr_origin_from must be a positive integer/),
        expect.stringMatching(/^WARN K1 docs\/adr\/0001-a\.md /),
      ]);
    });
  });

  it("reads the configured docs.adr", () => {
    const index = adrIndex("0001-a.md").replace("../../../adr/0001-a.md", "../../../decisions/0001-a.md");
    const r = k1({ ".maestro/config.yaml": "workflow:\n  docs:\n    adr: docs/decisions\n", [INDEX_PATH]: index, "docs/decisions/0001-a.md": adr() });
    expect(r).toEqual([expect.stringMatching(/^WARN K1 docs\/decisions\/0001-a\.md /)]);
  });
});

describe("ticket check K2: an accepted RFC of the ticket is cited by an ADR", () => {
  const k2 = (files: Record<string, string>): string[] => {
    seed();
    for (const [path, text] of Object.entries(files)) put(path, text);
    return step(check(), "K2");
  };
  const accepted = front({ ticket: ID, status: "accepted" });
  const warned = [expect.stringMatching(/^WARN K2 docs\/rfcs\/a\.md .*accepted.*ADR/)];

  it("is OK when a template ADR of the ticket links it", () => {
    expect(k2({ [RFC]: accepted, [INDEX_PATH]: adrIndex("0001-a.md"), "docs/adr/0001-a.md": adr("[rfc](../rfcs/a.md)") })).toEqual(ok("K2"));
  });

  it("WARNs naming the RFC that no ADR cites", () => {
    expect(k2({ [RFC]: accepted, "docs/adr/0001-x.md": adr("[other](../rfcs/aa.md) docs/rfcs/a.md-old") })).toEqual(warned);
  });

  it.each([
    ["an HTML comment", "<!-- docs/rfcs/a.md -->"],
    ["a code fence", "```text\ndocs/rfcs/a.md\n```"],
  ])("WARNs when the only citation is in %s", (_, body) => {
    expect(k2({ [RFC]: accepted, "docs/adr/0001-x.md": adr(body) })).toEqual(warned);
  });

  it("reads a CRLF RFC front matter like LF", () => {
    expect(k2({ [RFC]: accepted.replace(/\n/g, "\r\n") })).toEqual(warned);
  });

  it("is OK when any ADR cites it, and ignores an open RFC and another ticket's", () => {
    const r = k2({
      [RFC]: accepted,
      "docs/rfcs/b.md": front({ ticket: ID, status: "open" }),
      "docs/rfcs/c.md": front({ ticket: "OTHER-1", status: "accepted" }),
      "docs/adr/0001-x.md": adr("Origin: [a](../rfcs/a.md#proposal)."),
    });
    expect(r).toEqual(ok("K2"));
  });
});

describe("ticket check K3: a new task links its PRD", () => {
  const index = (type: string, body = ""): string => indexText(ID).replace("status:", `${type}\nstatus:`) + body;
  const k3 = (text: string, prd = false): string[] => {
    seed({ index: text });
    if (prd) put("docs/prds/a.md", "# A\n");
    return step(check(), "K3");
  };
  const warned = [expect.stringMatching(/^WARN K3 INDEX\.md: .*new-task.*docs\/prds\//)];

  it.each([
    ["no link", ""],
    ["a link to a file that is not there", "[PRD](../../prds/a.md)\n"],
    ["a link inside a comment", "<!-- [PRD](../../prds/a.md) -->\n"],
  ])("WARNs on a new task with %s", (_, body) => {
    expect(k3(index("type: new-task", body))).toEqual(warned);
  });

  it("is OK with a relative link to a PRD", () => {
    expect(k3(index("type: new-task", "[PRD](../../prds/a.md)\n"), true)).toEqual(ok("K3"));
  });

  it("WARNs on a link to the README of prds/", () => {
    seed({ index: index("type: new-task", "[PRD](../../prds/README.md)\n") });
    put("docs/prds/README.md", "x\n");
    expect(step(check(), "K3")).toEqual(warned);
  });

  it.each(["type: other", "type:", ""])("needs no PRD with %j", (type) => {
    expect(k3(index(type))).toEqual(ok("K3"));
  });
});

describe("a Records line written as a sentence", () => {
  it("does not take the final period as part of the path", () => {
    repo = makeTicketRepo();
    seedTicket(repo, { logbook: "# Logbook\n\n## 2026-01-01 - Phase 1: a\n\nwork\n- Records: `docs/adr/0001-a.md`, docs/adr/0002-b.md.\n" });
    put("docs/adr/0001-a.md", "# A\n");
    put("docs/adr/0002-b.md", "# B\n");
    const r = check();
    expect(step(r, "L2")).toEqual(ok("L2"));
    expect(step(r, "L3")).toEqual(ok("L3"));
  });
});

describe("templates and init", () => {
  const template = (name: string): string => readFileSync(join(__dirname, "..", "resources", "templates", name), "utf8");

  it("the templates carry the Records line and the type", () => {
    expect(template("LOGBOOK.md")).toMatch(/^- Records: </m);
    expect(template("INDEX.md")).toMatch(/^type: other\s+# new-task \| other/m);
  });

  it("a freshly initialised ticket has none of the new warnings", () => {
    repo = makeTicketRepo();
    expect(ticket(repo.project, "init", "--ticket", ID, "--mode", "local").exitCode).toBe(0);
    const r = check();
    for (const id of ["L2", "L3", "K1", "K2", "K3"]) expect(step(r, id), id).toEqual(ok(id));
  });

  it.each([
    ["ticket-init/SKILL.md", [/maestro docs new prd/, /type: new-task/, /maestro docs new brainstorm/]],
    ["ticket-analyze/SKILL.md", [/maestro docs new rfc/, /maestro docs new discussion/, /origin/]],
    ["delegate/SKILL.md", [/Records:/, /maestro docs new issue/]],
    ["delegate/workflow-rules.md", [/- Records: none: <reason>/, /new ticket: yes/]],
  ])("%s tells when to write the records", (file, patterns) => {
    const text = readFileSync(join(__dirname, "..", "resources", "skills", file), "utf8");
    for (const pattern of patterns) expect(text).toMatch(pattern);
  });
});
