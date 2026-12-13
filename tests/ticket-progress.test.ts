import { afterEach, describe, expect, it } from "vitest";
import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { git } from "./task-fixtures";
import { type Entry, ID, makeTicketRepo, outLines, progressText, seedTicket, ticket, today } from "./ticket-fixtures";
import type { TaskRepo } from "./task-fixtures";

let repo: TaskRepo;
afterEach(() => repo?.cleanup());
const file = (): string => join(repo.project, "docs", "tickets", ID, "PROGRESS.yaml");
const text = (): string => readFileSync(file(), "utf8");
const set = (phase: string, category: string, status: string, ...extra: string[]) =>
  ticket(repo.project, "progress", "set", "--phase", phase, "--category", category, "--status", status, ...extra);
const entry = (phase: number, category: string, status: string): Entry => ({ phase, category, status });

describe("maestro ticket progress set", () => {
  it("adds an entry to the empty file in the exact format, with today's date", () => {
    repo = makeTicketRepo();
    seedTicket(repo);
    const r = set("7", "documentation", "in-progress");
    expect(r.exitCode).toBe(0);
    expect(outLines(r).at(-1)).toBe("OK P4 phase 7 documentation in-progress");
    expect(text()).toBe(progressText(ID, [entry(7, "documentation", "in-progress")], today()));
  });

  it("replaces the status of an existing pair in place and keeps the order", () => {
    repo = makeTicketRepo();
    const before = [entry(6, "documentation", "done"), entry(6, "implementation", "in-progress"), entry(7, "documentation", "pending")];
    seedTicket(repo, { entries: before });
    expect(set("6", "implementation", "done").exitCode).toBe(0);
    expect(text()).toBe(progressText(ID, [entry(6, "documentation", "done"), entry(6, "implementation", "done"), entry(7, "documentation", "pending")], today()));
  });

  it("orders by phase (numeric) then category (byte order), whatever the insertion order", () => {
    repo = makeTicketRepo();
    seedTicket(repo);
    for (const [p, c] of [["3", "b"], ["10", "a"], ["3", "a"], ["2", "z"], ["3", "a-1"]] as const) expect(set(p, c, "pending").exitCode).toBe(0);
    const order = [...text().matchAll(/phase: (\d+)\n    category: (\S+)/g)].map((m) => `${m[1]}/${m[2]}`);
    expect(order).toEqual(["2/z", "3/a", "3/a-1", "3/b", "10/a"]);
  });

  it("a status that did not change prints unchanged, but updated is still rewritten", () => {
    repo = makeTicketRepo();
    seedTicket(repo, { progress: progressText(ID, [entry(7, "documentation", "done")], "2020-05-05") });
    const r = set("7", "documentation", "done");
    expect(r.exitCode).toBe(0);
    expect(outLines(r).at(-1)).toBe("OK P4 phase 7 documentation unchanged");
    expect(text()).toBe(progressText(ID, [entry(7, "documentation", "done")], today()));
  });

  it("any status to any status is allowed", () => {
    repo = makeTicketRepo();
    seedTicket(repo, { entries: [entry(1, "a", "done")] });
    expect(set("1", "a", "pending").exitCode).toBe(0);
    expect(text()).toContain("status: pending");
  });

  it("leaves no temporary file and does not touch git state", () => {
    repo = makeTicketRepo();
    seedTicket(repo);
    const head = git(repo.project, "rev-parse", "HEAD");
    set("1", "a", "done");
    expect(readdirSync(join(repo.project, "docs", "tickets", ID)).filter((f) => f.includes(".tmp-"))).toEqual([]);
    expect(git(repo.project, "rev-parse", "HEAD")).toBe(head);
    expect(git(repo.project, "status", "--porcelain")).toBe("M docs/tickets/TKT-1/PROGRESS.yaml");
  });

  it("P3 a failed write keeps the old file intact, removes nothing else and prints no P4", () => {
    repo = makeTicketRepo();
    seedTicket(repo, { entries: [entry(1, "a", "done")] });
    const old = text();
    const blocker = `${file()}.tmp-${process.pid}`;
    mkdirSync(blocker);
    const r = set("1", "a", "pending");
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/FAIL P3 /);
    expect(r.output).not.toMatch(/^(?:OK|FAIL|WARN) P4 /m);
    expect(text()).toBe(old);
    expect(existsSync(blocker)).toBe(true);
  });

  it("P1 refuses a bad phase, category or status with exit 2 and writes nothing", () => {
    repo = makeTicketRepo();
    seedTicket(repo);
    const old = text();
    const bad: [string, string, string][] = [
      ["01", "a", "done"], ["-1", "a", "done"], ["1.5", "a", "done"], ["x", "a", "done"], ["", "a", "done"],
      ["1", "Docs", "done"], ["1", "1a", "done"], ["1", "a_b", "done"], ["1", "a".repeat(41), "done"], ["1", "", "done"],
      ["1", "a", "finished"], ["1", "a", "Done"], ["1", "a", "in_progress"],
    ];
    for (const [p, c, s] of bad) {
      const r = set(p, c, s);
      expect(r.exitCode, `${p}/${c}/${s}`).toBe(2);
      expect(r.output).toContain("usage: maestro ticket progress set");
    }
    expect(text()).toBe(old);
  });

  it("P1 accepts phase 0 and a 40 character category", () => {
    repo = makeTicketRepo();
    seedTicket(repo);
    expect(set("0", "a".repeat(40), "pending").exitCode).toBe(0);
  });

  it("P1 refuses a missing, unknown or valueless flag with exit 2", () => {
    repo = makeTicketRepo();
    seedTicket(repo);
    const bad = [
      ["--phase", "1", "--category", "a"],
      ["--category", "a", "--status", "done"],
      ["--phase", "1", "--status", "done"],
      ["--phase", "1", "--category", "a", "--status", "done", "--force", "x"],
      ["--phase", "1", "--category", "a", "--status"],
      ["--phase", "1", "--category", "a", "--status", "done", "--phase", "2"],
    ];
    for (const args of bad) expect(ticket(repo.project, "progress", "set", ...args).exitCode, args.join(" ")).toBe(2);
  });

  it("P2 refuses a missing PROGRESS.yaml, says to run init and never creates it", () => {
    repo = makeTicketRepo();
    seedTicket(repo, { progress: null });
    const r = set("1", "a", "done");
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("FAIL P2 PROGRESS.yaml missing; run maestro ticket init");
    expect(existsSync(file())).toBe(false);
  });

  it("P2 refuses an invalid PROGRESS.yaml (hand edit) without repairing it", () => {
    repo = makeTicketRepo();
    const bad = progressText(ID, [entry(2, "a", "done"), entry(1, "a", "done")]);
    seedTicket(repo, { progress: bad });
    const r = set("3", "a", "done");
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/FAIL P2 PROGRESS.yaml is invalid: .*order/);
    expect(text()).toBe(bad);
  });

  it("P2 refuses a PROGRESS.yaml of another ticket", () => {
    repo = makeTicketRepo();
    seedTicket(repo, { progress: progressText("OTHER-9", []) });
    const r = set("1", "a", "done");
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("FAIL P2");
    expect(text()).toContain("ticket: OTHER-9");
  });

  it("resolves the ticket with --ticket among several folders", () => {
    repo = makeTicketRepo();
    seedTicket(repo, { id: "AAA-1" });
    seedTicket(repo, { id: "BBB-2" });
    expect(set("1", "a", "done").exitCode).toBe(2);
    expect(set("1", "a", "done", "--ticket", "BBB-2").exitCode).toBe(0);
    expect(readFileSync(join(repo.project, "docs", "tickets", "BBB-2", "PROGRESS.yaml"), "utf8")).toContain("phase: 1");
    expect(readFileSync(join(repo.project, "docs", "tickets", "AAA-1", "PROGRESS.yaml"), "utf8")).toContain("entries: []");
  });

  it("is not writing LOGBOOK.md or INDEX.md", () => {
    repo = makeTicketRepo();
    const dir = seedTicket(repo);
    set("1", "a", "done");
    expect(readFileSync(join(dir, "LOGBOOK.md"), "utf8")).toBe("# Logbook\n\n## 2026-01-01 - Phase 1: start\n\nwork\n- Records: none: fixture\n");
    expect(git(repo.project, "status", "--porcelain")).not.toContain("INDEX.md");
  });
});
