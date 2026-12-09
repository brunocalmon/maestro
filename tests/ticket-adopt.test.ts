import { afterEach, describe, expect, it } from "vitest";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { git } from "./task-fixtures";
import type { TaskRepo } from "./task-fixtures";
import { BEGIN, END, ID, indexText, makeTicketRepo, nextSessionText, outLines, progressText, seedTicket, ticket, today } from "./ticket-fixtures";

let repo: TaskRepo;
afterEach(() => repo?.cleanup());
const adopt = (...extra: string[]) => ticket(repo.project, "init", "--ticket", ID, "--adopt", ...extra);
const folder = (): string => join(repo.project, "docs", "tickets", ID);
const read = (name: string): string => readFileSync(join(folder(), name), "utf8");
/** Every file of the folder with its bytes, to compare before and after. */
const snapshot = (): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const name of (readdirSync(folder(), { recursive: true }) as string[]).sort()) {
    try {
      out[name] = readFileSync(join(folder(), name), "utf8");
    } catch {
      out[name] = "<directory>";
    }
  }
  return out;
};
const stage = (s: Parameters<typeof seedTicket>[1] = {}): void => {
  repo = makeTicketRepo();
  seedTicket(repo, s);
};

describe("maestro ticket init --adopt: the flags", () => {
  it("refuses --mode, a missing --ticket, a repeated --adopt, a stray value and an unknown flag with exit 2, writing nothing", () => {
    stage({ progress: null, nextSession: null });
    const before = snapshot();
    const bad = [
      ["init", "--ticket", ID, "--adopt", "--mode", "full"],
      ["init", "--adopt", "--ticket", ID, "--mode", "local"],
      ["init", "--adopt"],
      ["init", "--ticket", ID, "--adopt", "--adopt"],
      ["init", "--ticket", ID, "--adopt", "yes"],
      ["init", "--ticket", ID, "--adopt", "--force"],
      ["init", "--ticket", "tkt-1", "--adopt"],
      ["init", "--ticket", ID, "extra", "--adopt"],
    ];
    for (const args of bad) {
      const r = ticket(repo.project, ...args);
      expect(r.exitCode, args.join(" ")).toBe(2);
      expect(r.output).toContain("usage: maestro ticket init");
    }
    expect(snapshot()).toEqual(before);
  });

  it("without --adopt, --mode stays required and --adopt is not a way around it", () => {
    stage({ progress: null, nextSession: null });
    expect(ticket(repo.project, "init", "--ticket", ID).exitCode).toBe(2);
    expect(ticket(repo.project, "init", "--ticket", ID, "--mode", "full").exitCode).toBe(1);
  });

  it("--help documents --adopt", () => {
    stage();
    const r = ticket(repo.project, "init", "--help");
    expect(r.exitCode).toBe(0);
    expect(r.output).toContain("--adopt");
    expect(ticket(repo.project, "--help").output).toContain("--adopt");
  });
});

describe("maestro ticket init --adopt: the checks", () => {
  it("A1 refuses a missing folder and says to run init without --adopt", () => {
    repo = makeTicketRepo();
    const r = adopt();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL A1 /);
    expect(r.output).toContain("without --adopt");
    expect(existsSync(folder())).toBe(false);
  });

  it("A1 names the migrate dry run when the ticket is at the old <docs.root>/<ticket>/", () => {
    repo = makeTicketRepo();
    mkdirSync(join(repo.project, "docs", ID), { recursive: true });
    writeFileSync(join(repo.project, "docs", ID, "INDEX.md"), "---\nticket: TKT-1\n---\n");
    const r = adopt();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL A1 /);
    expect(r.output).toContain("maestro docs migrate --dry-run");
  });

  it("A1 refuses a file and a symlink to a folder elsewhere", () => {
    repo = makeTicketRepo();
    writeFileSync(folder(), "a file\n");
    expect(adopt().output).toMatch(/^FAIL A1 /);
    expect(readFileSync(folder(), "utf8")).toBe("a file\n");
    rmSync(folder());
    const elsewhere = join(repo.base, "elsewhere");
    mkdirSync(elsewhere);
    writeFileSync(join(elsewhere, "INDEX.md"), indexText(ID));
    symlinkSync(elsewhere, folder());
    const r = adopt();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL A1 /);
    expect(readdirSync(elsewhere)).toEqual(["INDEX.md"]);
  });

  it("A2 refuses a missing INDEX.md, a missing front matter, another ticket, a bad or missing mode", () => {
    const cases: [string | null, RegExp][] = [
      [null, /FAIL A2 .*INDEX\.md.*missing|FAIL A2 .*no INDEX\.md/],
      ["# no front matter\n", /FAIL A2 .*front matter/],
      [indexText("OTHER-9"), /FAIL A2 .*ticket.*OTHER-9/],
      [indexText(ID, "both"), /FAIL A2 .*mode.*both/],
      ["---\nticket: TKT-1\nstatus: DRAFT\n---\n", /FAIL A2 .*mode/],
    ];
    for (const [index, pattern] of cases) {
      stage({ index, progress: null, nextSession: null });
      const before = snapshot();
      const r = adopt();
      expect(r.exitCode, String(index)).toBe(1);
      expect(r.output).toMatch(pattern);
      expect(r.output).not.toContain("A3");
      expect(snapshot()).toEqual(before);
      repo.cleanup();
    }
  });
});

describe("maestro ticket init --adopt: the writes", () => {
  it("creates PROGRESS.yaml and NEXT-SESSION.md when both are missing, with the mode of INDEX.md, and leaves every other file byte for byte", () => {
    stage({ mode: "local", progress: null, nextSession: null });
    const before = snapshot();
    const head = git(repo.project, "rev-parse", "HEAD");
    const r = adopt();
    expect(r.exitCode).toBe(0);
    const lines = outLines(r);
    expect(lines.slice(0, 4).map((l) => l.split(" ").slice(0, 2).join(" "))).toEqual(["OK A1", "OK A2", "OK A3", "OK A4"]);
    expect(lines.at(-1)).toMatch(/^next: .*maestro ticket progress set/);
    expect(read("PROGRESS.yaml")).toBe(progressText(ID, [], today()));
    expect(read("NEXT-SESSION.md")).toBe(nextSessionText(ID, [], today()).replace("mode: full", "mode: local"));
    const after = snapshot();
    for (const name of Object.keys(before)) expect(after[name], name).toBe(before[name]);
    expect(Object.keys(after).sort()).toEqual([...Object.keys(before), "NEXT-SESSION.md", "PROGRESS.yaml"].sort());
    expect(git(repo.project, "rev-parse", "HEAD")).toBe(head);
    expect(git(repo.project, "status", "--porcelain")).not.toContain("LOGBOOK");
  });

  it("leaves an existing PROGRESS.yaml untouched, even one that check would refuse", () => {
    stage({ progress: "garbage\n", nextSession: null });
    const r = adopt();
    expect(r.exitCode).toBe(0);
    expect(read("PROGRESS.yaml")).toBe("garbage\n");
    expect(existsSync(join(folder(), "NEXT-SESSION.md"))).toBe(true);
  });

  it("leaves a NEXT-SESSION.md that has both markers untouched", () => {
    const mine = nextSessionText(ID, ["my prompt"], "2025-05-05");
    stage({ progress: null, nextSession: mine });
    expect(adopt().exitCode).toBe(0);
    expect(read("NEXT-SESSION.md")).toBe(mine);
    expect(read("PROGRESS.yaml")).toBe(progressText(ID, [], today()));
  });

  it("appends an empty delimited block to a NEXT-SESSION.md without markers and changes nothing else", () => {
    for (const mine of ["# my notes\n\nsome text\n", "# no trailing newline"]) {
      stage({ nextSession: mine });
      const r = adopt();
      expect(r.exitCode).toBe(0);
      const text = read("NEXT-SESSION.md");
      expect(text.startsWith(mine)).toBe(true);
      expect(text.slice(mine.length)).toMatch(new RegExp(`^\\n*${BEGIN}\\n${END}\\n$`));
      repo.cleanup();
    }
  });

  it("A4 refuses a NEXT-SESSION.md with one marker only, and writes nothing, not even the missing PROGRESS.yaml", () => {
    for (const mine of [`# x\n${BEGIN}\n`, `# x\n${END}\n`]) {
      stage({ progress: null, nextSession: mine });
      const before = snapshot();
      const r = adopt();
      expect(r.exitCode).toBe(1);
      expect(r.output).toMatch(/FAIL A4 /);
      expect(snapshot()).toEqual(before);
      repo.cleanup();
    }
  });

  it("is idempotent: with nothing missing it says so, exits 0 and changes no byte", () => {
    stage();
    const before = snapshot();
    const r = adopt();
    expect(r.exitCode).toBe(0);
    expect(r.output).toContain("nothing to adopt");
    expect(snapshot()).toEqual(before);
    expect(git(repo.project, "status", "--porcelain")).toBe("");
    const again = adopt();
    expect(again.output).toBe(r.output);
  });

  it("a second run after an adoption changes nothing", () => {
    stage({ progress: null, nextSession: "# notes\n" });
    adopt();
    const first = snapshot();
    const r = adopt();
    expect(r.exitCode).toBe(0);
    expect(r.output).toContain("nothing to adopt");
    expect(snapshot()).toEqual(first);
  });

  it("leaves no temporary file behind and adds nothing outside the ticket folder", () => {
    stage({ progress: null, nextSession: "# notes\n" });
    adopt();
    expect(readdirSync(folder()).filter((n) => n.startsWith("."))).toEqual([]);
    expect(readdirSync(join(repo.project, "docs", "tickets")).sort()).toEqual(["TKT-1", "_template"]);
  });

  it("makes a ticket that progress set and check can use", () => {
    stage({ progress: null, nextSession: null });
    adopt();
    expect(ticket(repo.project, "progress", "set", "--phase", "1", "--category", "code", "--status", "done", "--ticket", ID).exitCode).toBe(0);
  });
});
