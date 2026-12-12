import { afterEach, describe, expect, it } from "vitest";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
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

describe("ticket check L3: the paths of every Records line exist", () => {
  it("WARNs for each missing path of any entry, once, naming the file and the line", () => {
    seed({
      logbook: logbook(
        entry("2026-01-01", "- Records: docs/gone.md, docs/tickets/TKT-1/INDEX.md"),
        entry("2026-01-02", "- Records: `docs/gone.md`, docs/also-gone.md"),
      ),
    });
    expect(step(check(), "L3")).toEqual([
      expect.stringMatching(/^WARN L3 LOGBOOK\.md:5: .*docs\/gone\.md.*does not exist.*create/),
      expect.stringMatching(/^WARN L3 LOGBOOK\.md:9: .*docs\/also-gone\.md.*does not exist/),
    ]);
    expect(check().exitCode).toBe(0);
  });

  it("is OK when every listed path exists, and ignores none", () => {
    seed({ logbook: logbook(entry("2026-01-01", "- Records: none: docs/gone.md was not made"), entry("2026-01-02", "- Records: docs/tickets")) });
    expect(step(check(), "L3")).toEqual(ok("L3"));
  });
});

describe("ticket check K1: an ADR of the ticket cites its origin", () => {
  const k1 = (files: Record<string, string>): string[] => {
    seed();
    for (const [path, text] of Object.entries(files)) put(path, text);
    return step(check(), "K1");
  };

  it("WARNs naming the ADR that cites no RFC nor discussion", () => {
    const r = k1({ "docs/adr/0001-a.md": `${front({ ticket: ID })}text about \`rfcs/\` and discussions/README.md\n` });
    expect(r).toEqual([expect.stringMatching(/^WARN K1 docs\/adr\/0001-a\.md .*link.*docs\/rfcs\/.*docs\/discussions\//)]);
  });

  it("is OK with a link or a path, and does not judge another ticket's ADR or one without front matter", () => {
    const r = k1({
      "docs/adr/0001-a.md": `${front({ ticket: ID })}[rfc](../rfcs/a.md)\n`,
      "docs/adr/0002-b.md": `${front({ ticket: `"${ID}"` })}Origin: docs/discussions/2026-01-01-b.md\n`,
      "docs/adr/0003-c.md": `${front({ ticket: "OTHER-1" })}none\n`,
      "docs/adr/0004-d.md": "# no front matter\n",
    });
    expect(r).toEqual(ok("K1"));
  });

  describe("from the number of workflow.docs.adr_origin_from", () => {
    const orphan = front({ ticket: ID });
    const from = (value: string): string => `workflow:\n  docs:\n    adr_origin_from: ${value}\n`;

    it("ignores a lower number, and checks that number, higher ones and a file without one", () => {
      const r = k1({
        ".maestro/config.yaml": from("28"),
        "docs/adr/0027-old.md": orphan,
        "docs/adr/0028-first.md": orphan,
        "docs/adr/0100-later.md": orphan,
        "docs/adr/unnumbered.md": orphan,
      });
      expect(r.map((l) => l.split(" ")[2])).toEqual(["docs/adr/0028-first.md", "docs/adr/0100-later.md", "docs/adr/unnumbered.md"]);
    });

    it.each(["0", "-1", "2.5", '"28"', "all", ""])("reports the invalid value %s and checks every ADR", (value) => {
      const r = k1({ ".maestro/config.yaml": from(value), "docs/adr/0001-a.md": orphan });
      expect(r).toEqual([
        expect.stringMatching(/^WARN K1 \.maestro\/config\.yaml: workflow\.docs\.adr_origin_from must be a positive integer/),
        expect.stringMatching(/^WARN K1 docs\/adr\/0001-a\.md /),
      ]);
    });
  });

  it("reads the configured docs.adr", () => {
    const r = k1({ ".maestro/config.yaml": "workflow:\n  docs:\n    adr: docs/decisions\n", "docs/decisions/0001-a.md": front({ ticket: ID }) });
    expect(r).toEqual([expect.stringMatching(/^WARN K1 docs\/decisions\/0001-a\.md /)]);
  });
});

describe("ticket check K2: an accepted RFC of the ticket is cited by an ADR", () => {
  const k2 = (files: Record<string, string>): string[] => {
    seed();
    for (const [path, text] of Object.entries(files)) put(path, text);
    return step(check(), "K2");
  };

  it("WARNs naming the RFC that no ADR cites", () => {
    const r = k2({
      "docs/rfcs/a.md": front({ ticket: ID, status: "accepted" }),
      "docs/adr/0001-x.md": `${front({ ticket: ID })}[other](../rfcs/aa.md) docs/rfcs/a.md-old\n`,
    });
    expect(r).toEqual([expect.stringMatching(/^WARN K2 docs\/rfcs\/a\.md .*accepted.*ADR/)]);
  });

  it("is OK when any ADR cites it, and ignores an open RFC and another ticket's", () => {
    const r = k2({
      "docs/rfcs/a.md": front({ ticket: ID, status: "accepted" }),
      "docs/rfcs/b.md": front({ ticket: ID, status: "open" }),
      "docs/rfcs/c.md": front({ ticket: "OTHER-1", status: "accepted" }),
      "docs/adr/0001-x.md": `${front({ ticket: "OTHER-1" })}Origin: [a](../rfcs/a.md#proposal).\n`,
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
    seedTicket(repo, { logbook: "# Logbook\n\n## 2026-01-01 - Phase 1: a\n\nwork\n- Records: `docs/adr/0001-a.md`, docs/gone.md.\n" });
    put("docs/adr/0001-a.md", "# A\n");
    const r = check();
    expect(step(r, "L2")).toEqual(ok("L2"));
    expect(step(r, "L3")).toEqual([expect.stringMatching(/^WARN L3 LOGBOOK\.md:6: .*docs\/gone\.md,/)]);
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
