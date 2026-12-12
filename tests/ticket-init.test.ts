import { afterEach, describe, expect, it } from "vitest";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { COMMANDS, run } from "../src/cli";
import { git } from "./task-fixtures";
import { ID, makeTicketRepo, nextSessionText, outLines, progressText, ticket, today } from "./ticket-fixtures";
import type { TaskRepo } from "./task-fixtures";

let repo: TaskRepo;
afterEach(() => repo?.cleanup());
const init = (...extra: string[]) => ticket(repo.project, "init", "--ticket", ID, "--mode", "full", ...extra);
const folder = (): string => join(repo.project, "docs", "tickets", ID);
const tree = (dir: string): string[] => (existsSync(dir) ? (readdirSync(dir, { recursive: true }) as string[]).sort() : []);
const docsEntries = (): string[] => readdirSync(join(repo.project, "docs", "tickets")).sort();

describe("maestro ticket init", () => {
  it("creates the ticket folder, one OK line per step, then the next-step line", () => {
    repo = makeTicketRepo();
    const r = init();
    expect(r.exitCode).toBe(0);
    const lines = outLines(r);
    expect(lines.slice(0, -2).map((l) => l.split(" ").slice(0, 2).join(" "))).toEqual(["OK I2", "OK I3", "OK I4", "OK I5", "OK I6"]);
    expect(lines.at(-2)).toBe("OK I7 created docs/tickets/TKT-1/");
    expect(lines.at(-1)).toBe("next: fill the placeholders of INDEX.md, then run maestro ticket status");
  });

  it("I4 copies the template without the ADR example, keeping adr/000-index.md and delegations/", () => {
    repo = makeTicketRepo();
    init();
    const files = tree(folder());
    expect(files).not.toContain(join("adr", "0001-decision-template.md"));
    expect(files).toContain(join("adr", "000-index.md"));
    expect(files).toContain(join("delegations", "briefing.md"));
    expect(files).toContain("LOGBOOK.md");
    expect(existsSync(join(repo.project, "docs", "tickets", "_template", "adr", "0001-decision-template.md"))).toBe(true);
  });

  it("I5 replaces the four front matter lines whole and leaves type and the body alone", () => {
    repo = makeTicketRepo();
    init();
    const text = readFileSync(join(folder(), "INDEX.md"), "utf8");
    const [, fm, body] = text.split(/^---$/m);
    expect(fm).toBe(`\nticket: ${ID}\nmode: full\nstatus: DRAFT\ntype: other           # new-task | other; new-task requires a PRD (docs/prds/) linked here; absent means no PRD check\nupdated: ${today()}\n`);
    const original = readFileSync(join(repo.project, "docs", "tickets", "_template", "INDEX.md"), "utf8").split(/^---$/m)[2];
    expect(body).toBe(original);
  });

  it("I6 creates the empty PROGRESS.yaml and the NEXT-SESSION.md of the ADR, byte for byte", () => {
    repo = makeTicketRepo();
    init();
    expect(readFileSync(join(folder(), "PROGRESS.yaml"), "utf8")).toBe(progressText(ID, [], today()));
    expect(readFileSync(join(folder(), "NEXT-SESSION.md"), "utf8")).toBe(nextSessionText(ID, [], today()));
  });

  it("I6 records the chosen mode in NEXT-SESSION.md", () => {
    repo = makeTicketRepo();
    expect(ticket(repo.project, "init", "--ticket", ID, "--mode", "local").exitCode).toBe(0);
    expect(readFileSync(join(folder(), "NEXT-SESSION.md"), "utf8")).toContain("mode: local\n");
    expect(readFileSync(join(folder(), "INDEX.md"), "utf8")).toContain("\nmode: local\n");
  });

  it("leaves no temporary folder behind and touches no git state", () => {
    repo = makeTicketRepo();
    const head = git(repo.project, "rev-parse", "HEAD");
    init();
    expect(docsEntries()).toEqual(["TKT-1", "_template"]);
    expect(git(repo.project, "rev-parse", "HEAD")).toBe(head);
    expect(git(repo.project, "status", "--porcelain")).toBe("?? docs/tickets/TKT-1/");
  });

  it("works from a subfolder of the worktree", () => {
    repo = makeTicketRepo();
    expect(ticket(join(repo.project, "docs", "tickets", "_template", "adr"), "init", "--ticket", ID, "--mode", "full").exitCode).toBe(0);
    expect(existsSync(join(folder(), "INDEX.md"))).toBe(true);
  });

  it("uses workflow.docs.root and workflow.ticket.pattern of config.yaml", () => {
    repo = makeTicketRepo();
    mkdirSync(join(repo.project, ".maestro"));
    writeFileSync(join(repo.project, ".maestro", "config.yaml"), "workflow:\n  ticket:\n    pattern: '^T[0-9]+$'\n  docs:\n    root: records\n");
    cpSync(join(repo.project, "docs", "tickets", "_template"), join(repo.project, "records", "tickets", "_template"), { recursive: true });
    expect(ticket(repo.project, "init", "--ticket", ID, "--mode", "full").exitCode).toBe(2);
    const r = ticket(repo.project, "init", "--ticket", "T7", "--mode", "full");
    expect(r.exitCode).toBe(0);
    expect(r.output).toContain("OK I7 created records/tickets/T7/");
    expect(existsSync(join(repo.project, "records", "tickets", "T7", "PROGRESS.yaml"))).toBe(true);
  });

  it("I1 refuses a missing flag, a bad id, a bad mode and any unknown flag or missing value, with exit 2 and nothing created", () => {
    repo = makeTicketRepo();
    const bad = [
      ["init", "--mode", "full"],
      ["init", "--ticket", ID],
      ["init", "--ticket", "tkt-1", "--mode", "full"],
      ["init", "--ticket", "../x-1", "--mode", "full"],
      ["init", "--ticket", ID, "--mode", "both"],
      ["init", "--ticket", ID, "--mode", "full", "--force", "yes"],
      ["init", "--ticket", ID, "--mode"],
      ["init", "--ticket", ID, "--ticket", ID, "--mode", "full"],
      ["init", "--ticket", ID, "--mode", "full", "extra"],
    ];
    for (const args of bad) {
      const r = ticket(repo.project, ...args);
      expect(r.exitCode, args.join(" ")).toBe(2);
      expect(r.output).toContain("usage: maestro ticket init");
    }
    expect(docsEntries()).toEqual(["_template"]);
  });

  it("I2 refuses a missing template and says to run maestro setup", () => {
    repo = makeTicketRepo();
    rmSync(join(repo.project, "docs", "tickets", "_template"), { recursive: true });
    const r = init();
    expect(r.exitCode).toBe(1);
    expect(r.output).toBe("FAIL I2 template not found at docs/tickets/_template/; run maestro setup");
    expect(docsEntries()).toEqual([]);
  });

  it("I3 refuses an existing folder, file or dangling symlink and changes nothing", () => {
    repo = makeTicketRepo();
    mkdirSync(folder());
    writeFileSync(join(folder(), "mine.md"), "keep\n");
    let r = init();
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("FAIL I3 docs/tickets/TKT-1/ already exists; nothing was changed");
    expect(r.output).not.toContain("I4");
    expect(tree(folder())).toEqual(["mine.md"]);
    expect(readFileSync(join(folder(), "mine.md"), "utf8")).toBe("keep\n");
    rmSync(folder(), { recursive: true });
    writeFileSync(folder(), "a file\n");
    expect(init().output).toContain("FAIL I3");
    expect(readFileSync(folder(), "utf8")).toBe("a file\n");
    rmSync(folder());
    symlinkSync(join(repo.base, "nowhere"), folder());
    expect(init().output).toContain("FAIL I3");
    expect(docsEntries()).toEqual(["TKT-1", "_template"]);
  });

  it("I5 refuses a template INDEX.md missing a key or a front matter, creating no folder and leaving no temporary one", () => {
    repo = makeTicketRepo();
    const indexPath = join(repo.project, "docs", "tickets", "_template", "INDEX.md");
    const original = readFileSync(indexPath, "utf8");
    writeFileSync(indexPath, original.replace(/^status:.*\n/m, ""));
    let r = init();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/\nFAIL I5 INDEX.md of the template has no status line$/);
    expect(docsEntries()).toEqual(["_template"]);
    writeFileSync(indexPath, original.replace(/^---\n[\s\S]*?\n---\n/, ""));
    r = init();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/FAIL I5 INDEX.md of the template has no front matter|FAIL I5 INDEX.md of the template has no ticket line/);
    expect(docsEntries()).toEqual(["_template"]);
  });

  it("does not run any ticket-less command without usage: --help prints usage and exit 0", () => {
    repo = makeTicketRepo();
    for (const flag of ["--help", "-h"]) {
      const r = ticket(repo.project, "init", flag);
      expect(r.exitCode).toBe(0);
      expect(r.output).toContain("--ticket");
      expect(r.output).toContain("--mode full|local");
    }
    expect(docsEntries()).toEqual(["_template"]);
  });
});

describe("maestro ticket (command surface)", () => {
  it("is a registered command, listed by the top-level help", () => {
    expect(Object.keys(COMMANDS)).toContain("ticket");
    expect(run(["--help"]).output).toContain("ticket");
  });

  it("an unknown or missing subcommand is a usage error; --help lists the four subcommands", () => {
    repo = makeTicketRepo();
    expect(ticket(repo.project).exitCode).toBe(2);
    expect(ticket(repo.project, "bogus").exitCode).toBe(2);
    expect(ticket(repo.project, "progress").exitCode).toBe(2);
    expect(ticket(repo.project, "progress", "get").exitCode).toBe(2);
    const help = ticket(repo.project, "--help");
    expect(help.exitCode).toBe(0);
    for (const word of ["init", "progress set", "status", "check"]) expect(help.output).toContain(word);
  });

  it("outside a git working tree it exits 2 and says so", () => {
    repo = makeTicketRepo();
    const r = ticket(repo.base, "status");
    expect(r.exitCode).toBe(2);
    expect(r.output).toContain("not inside a git working tree");
  });
});
