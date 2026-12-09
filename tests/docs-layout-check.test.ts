import { afterEach, describe, expect, it } from "vitest";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { diagnoseMaestroProject } from "../src/doctor/maestro";
import { inspectDependencies, type Environment } from "../src/doctor";
import { git, type TaskRepo } from "./task-fixtures";
import { indexText, makeTicketRepo, outLines, seedTicket, ticket, ID } from "./ticket-fixtures";

let repo: TaskRepo;
afterEach(() => repo?.cleanup());
const put = (path: string, text = "x\n"): void => {
  mkdirSync(join(repo.project, path, ".."), { recursive: true });
  writeFileSync(join(repo.project, path), text);
};
const check = (...extra: string[]) => ticket(repo.project, "check", ...extra);
const s1 = (r: { output: string }): string[] => outLines(r).filter((l) => l.split(" ")[1] === "S1");

describe("ticket check step S1", () => {
  it("is OK on the layout and counts as OK, not as a warning", () => {
    repo = makeTicketRepo();
    seedTicket(repo);
    put("docs/README.md");
    put("docs/rfcs/README.md");
    const r = check();
    expect(s1(r)).toHaveLength(1);
    expect(s1(r)[0]).toMatch(/^OK S1 /);
    expect(r.exitCode).toBe(0);
  });

  it("WARNs for a folder outside the kinds, a loose file and a tracked findings/, and never fails", () => {
    repo = makeTicketRepo();
    seedTicket(repo);
    put("docs/runbooks/a.md");
    put("docs/notes.md");
    put("findings/internal/FIND-INT-001-x.md");
    git(repo.project, "add", ".");
    const r = check();
    expect(s1(r).every((l) => l.startsWith("WARN S1 "))).toBe(true);
    expect(s1(r).map((l) => l.split(" ")[2]).sort()).toEqual(["docs/notes.md", "docs/runbooks/", "findings/"]);
    expect(r.exitCode).toBe(0);
  });

  it("does not warn for an untracked findings/ nor for the configured docs.adr", () => {
    repo = makeTicketRepo();
    seedTicket(repo);
    put("findings/internal/a.md");
    put(".maestro/config.yaml", "workflow:\n  docs:\n    adr: docs/decisions\n");
    put("docs/decisions/0001.md");
    expect(s1(check())[0]).toMatch(/^OK S1 /);
  });

  it("is a FAIL naming the command in the old layout, even when the asked ticket is in the new one", () => {
    repo = makeTicketRepo();
    seedTicket(repo);
    put("docs/OLD-7/INDEX.md", indexText("OLD-7"));
    const r = check("--ticket", ID);
    expect(s1(r)).toEqual(["FAIL S1 old layout found (docs/OLD-7/); run `maestro docs migrate --dry-run`"]);
    expect(r.exitCode).toBe(1);
  });

  it("is a FAIL with the command when the ticket itself is in the old layout", () => {
    repo = makeTicketRepo();
    put("docs/TKT-1/INDEX.md", indexText(ID));
    const r = check("--ticket", ID);
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("maestro docs migrate --dry-run");
  });
});

const present: Environment = { resolveNpm: () => "1", resolveLocalPython: () => "1", resolveOnPath: () => "1" };

describe("doctor and the old layout", () => {
  it("prints a FAIL naming the command and exits 1; the new layout prints nothing about it", () => {
    repo = makeTicketRepo();
    seedTicket(repo);
    expect(diagnoseMaestroProject(repo.project).filter((f) => f.area === "docs")).toEqual([]);
    put("docs/OLD-7/INDEX.md", indexText("OLD-7"));
    const found = diagnoseMaestroProject(repo.project).filter((f) => f.area === "docs");
    expect(found).toEqual([{ level: "FAIL", area: "docs", message: "old layout found (docs/OLD-7/); run `maestro docs migrate --dry-run`" }]);
    const report = inspectDependencies(present, repo.project, () => [], () => [], () => [{ name: "skills", status: "OK" }], diagnoseMaestroProject);
    expect(report.maestro).toContainEqual(found[0]);
    expect(report.exitCode).toBe(1);
  });
});

describe("C-8: shipped text never names a root findings/", () => {
  const shipped = [
    "src/extensions/router.ts",
    "resources/agents/maestro/behavior.md",
    "resources/templates/delegations/briefing.md",
    "resources/skills/ticket-verify/SKILL.md",
    "resources/skills/delegate/SKILL.md",
    "resources/hooks/skills-project.md",
    "resources/hooks/skills-project-session.md",
  ];
  it.each(shipped)("%s points at <docs.root>/findings/", (file) => {
    const text = readFileSync(join(__dirname, "..", file), "utf8");
    expect(text).not.toMatch(/(^|[^>\w/.-])`?findings\/(`|external|internal)/m);
    expect(text).toContain("<docs.root>/findings/");
  });
});
