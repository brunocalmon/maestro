import { afterEach, describe, expect, it } from "vitest";
import { mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { git } from "./task-fixtures";
import { BEGIN, END, type Entry, ID, makeTicketRepo, nextSessionText, outLines, progressText, seedTicket, ticket } from "./ticket-fixtures";
import type { TaskRepo } from "./task-fixtures";

let repo: TaskRepo;
afterEach(() => repo?.cleanup());
const e = (phase: number, category: string, status: string): Entry => ({ phase, category, status });
const status = (...extra: string[]) => ticket(repo.project, "status", ...extra);
const top = (): string => realpathSync(repo.project);
/** The files of the project (not .git), as path to content, to prove nothing was written. */
const snapshot = (): Record<string, string> =>
  Object.fromEntries(
    (readdirSync(repo.project, { recursive: true, withFileTypes: true }) as import("node:fs").Dirent[])
      .filter((d) => d.isFile() && !d.parentPath.includes(".git"))
      .map((d) => [join(d.parentPath, d.name), readFileSync(join(d.parentPath, d.name), "utf8")]),
  );

const PROMPT = ["Read docs/tickets/TKT-1/INDEX.md and LOGBOOK.md, then continue Phase 7 at", "the item \"ticket check\". Do not start Phase 8 before the human accepts ADR 0027."];
const DONE_5_6_NOW_7 = [e(5, "documentation", "done"), e(5, "implementation", "done"), e(6, "documentation", "done"), e(7, "documentation", "in-progress"), e(7, "implementation", "pending"), e(8, "documentation", "pending")];

describe("maestro ticket status", () => {
  it("prints the Wayfinder of the ADR, line for line", () => {
    repo = makeTicketRepo();
    git(repo.project, "checkout", "-b", "feat/tkt-1-phase7");
    seedTicket(repo, { status: "IMPLEMENTING", entries: DONE_5_6_NOW_7, block: PROMPT });
    const r = status();
    expect(r.exitCode).toBe(0);
    expect(r.output).toBe(
      [
        "Wayfinder - TKT-1",
        "Ticket:     TKT-1",
        "Mode:       full",
        "Status:     IMPLEMENTING",
        "Branch:     feat/tkt-1-phase7",
        `Worktree:   ${top()} (primary)`,
        "Clean tree: yes",
        "",
        "Done: phase 5, phase 6",
        "Now:  phase 7 (documentation: in-progress, implementation: pending)",
        "Next: phase 8",
        "",
        "Next-session prompt (docs/tickets/TKT-1/NEXT-SESSION.md):",
        ...PROMPT,
      ].join("\n"),
    );
  });

  it("copies the prompt between the delimiters byte for byte, interior blank lines, spaces and tabs included", () => {
    repo = makeTicketRepo();
    const block = ["  indented with two spaces", "", "\ttab and trailing spaces   ", "", "<!-- some other comment -->", "# not a heading ## **bold** `code`", "- [ ] item"];
    seedTicket(repo, { block });
    const out = status().output;
    expect(out.endsWith(`Next-session prompt (docs/tickets/TKT-1/NEXT-SESSION.md):\n${block.join("\n")}`)).toBe(true);
  });

  it("drops only the leading and trailing blank lines of the block", () => {
    repo = makeTicketRepo();
    seedTicket(repo, { block: ["", "   ", "first", "", "last", "", ""] });
    expect(status().output.endsWith("NEXT-SESSION.md):\nfirst\n\nlast")).toBe(true);
  });

  it("accepts delimiters with leading and trailing spaces", () => {
    repo = makeTicketRepo();
    seedTicket(repo, { nextSession: `intro\n  ${BEGIN}  \nthe prompt\n\t${END}\ntail\n` });
    expect(status().output.endsWith("NEXT-SESSION.md):\nthe prompt")).toBe(true);
  });

  it("prints unknown (<file>: <why>) for the prompt when the block is empty, the file or a marker is missing, or a marker is repeated", () => {
    const cases: [string | null, RegExp][] = [
      [nextSessionText(ID, []), /unknown \(docs\/tickets\/TKT-1\/NEXT-SESSION\.md: the block is empty\)$/],
      [null, /unknown \(docs\/tickets\/TKT-1\/NEXT-SESSION\.md: file missing\)$/],
      [`x\n${BEGIN}\ntext\n`, /unknown \(docs\/tickets\/TKT-1\/NEXT-SESSION\.md: .*end marker.*\)$/],
      [`x\ntext\n${END}\n`, /unknown \(docs\/tickets\/TKT-1\/NEXT-SESSION\.md: .*begin marker.*\)$/],
      [`${BEGIN}\na\n${BEGIN}\nb\n${END}\n`, /unknown \(docs\/tickets\/TKT-1\/NEXT-SESSION\.md: .*more than one.*\)$/],
      [`${END}\na\n${BEGIN}\n`, /unknown \(docs\/tickets\/TKT-1\/NEXT-SESSION\.md: .*before.*\)$/],
    ];
    for (const [nextSession, expected] of cases) {
      repo = makeTicketRepo();
      seedTicket(repo, { nextSession });
      const r = status();
      expect(r.exitCode).toBe(0);
      expect(r.output).toMatch(expected);
      repo.cleanup();
    }
  });

  it("prints the three phase lines as unknown when PROGRESS.yaml is missing", () => {
    repo = makeTicketRepo();
    seedTicket(repo, { progress: null });
    const r = status();
    expect(r.exitCode).toBe(0);
    const miss = "unknown (docs/tickets/TKT-1/PROGRESS.yaml: file missing)";
    expect(outLines(r).filter((l) => /^(Done|Now|Next):/.test(l))).toEqual([`Done: ${miss}`, `Now:  ${miss}`, `Next: ${miss}`]);
  });

  it("prints the three phase lines as unknown, with the reason, when PROGRESS.yaml is invalid", () => {
    repo = makeTicketRepo();
    seedTicket(repo, { progress: progressText(ID, [e(2, "a", "done"), e(1, "a", "done")]) });
    const lines = outLines(status()).filter((l) => /^(Done|Now|Next):/.test(l));
    expect(lines).toHaveLength(3);
    for (const l of lines) expect(l).toMatch(/unknown \(docs\/tickets\/TKT-1\/PROGRESS\.yaml: .*order.*\)$/);
  });

  it("prints unknown for each INDEX.md datum it cannot read", () => {
    repo = makeTicketRepo();
    seedTicket(repo, { index: "---\nticket: TKT-1\nupdated: 2026-01-01\n---\nbody\n" });
    const lines = outLines(status());
    expect(lines).toContain("Ticket:     TKT-1");
    expect(lines).toContain("Mode:       unknown (docs/tickets/TKT-1/INDEX.md: no mode line)");
    expect(lines).toContain("Status:     unknown (docs/tickets/TKT-1/INDEX.md: no status line)");
    repo.cleanup();
    repo = makeTicketRepo();
    seedTicket(repo, { index: "no front matter\n" });
    expect(outLines(status())).toContain("Status:     unknown (docs/tickets/TKT-1/INDEX.md: no front matter)");
    repo.cleanup();
    repo = makeTicketRepo();
    seedTicket(repo, { index: null });
    const r = status("--ticket", ID); // without INDEX.md the folder is no candidate (rule 3), so the id is given
    expect(r.exitCode).toBe(0);
    expect(outLines(r)).toContain("Ticket:     unknown (docs/tickets/TKT-1/INDEX.md: file missing)");
  });

  it("prints Branch as unknown on a detached HEAD", () => {
    repo = makeTicketRepo();
    seedTicket(repo);
    git(repo.project, "checkout", "--detach");
    expect(outLines(status())).toContain("Branch:     unknown (git: detached HEAD)");
  });

  it("prints Clean tree as no (N changed)", () => {
    repo = makeTicketRepo();
    seedTicket(repo);
    writeFileSync(join(repo.project, "one.txt"), "1");
    writeFileSync(join(repo.project, "two.txt"), "2");
    writeFileSync(join(repo.project, "a.txt"), "changed");
    expect(outLines(status())).toContain("Clean tree: no (3 changed)");
  });

  it("prints (linked) in a linked worktree", () => {
    repo = makeTicketRepo();
    seedTicket(repo);
    git(repo.project, "worktree", "add", repo.worktree, "-b", "feat/linked");
    const r = ticket(repo.worktree, "status");
    expect(r.exitCode).toBe(0);
    expect(outLines(r)).toContain(`Worktree:   ${realpathSync(repo.worktree)} (linked)`);
    expect(outLines(r)).toContain("Branch:     feat/linked");
  });

  it("derives the phase states: all done, all pending, anything else in-progress; Next is the lowest pending phase", () => {
    repo = makeTicketRepo();
    seedTicket(repo, { entries: [e(1, "a", "done"), e(2, "a", "done"), e(2, "b", "pending"), e(3, "a", "in-progress"), e(4, "a", "pending"), e(4, "b", "pending"), e(9, "a", "pending")] });
    const lines = outLines(status());
    expect(lines).toContain("Done: phase 1");
    expect(lines).toContain("Now:  phase 2 (a: done, b: pending); phase 3 (a: in-progress)");
    expect(lines).toContain("Next: phase 4");
  });

  it("prints none, not unknown, for an empty list", () => {
    repo = makeTicketRepo();
    seedTicket(repo);
    const lines = outLines(status());
    expect(lines).toContain("Done: none");
    expect(lines).toContain("Now:  none");
    expect(lines).toContain("Next: none");
  });

  it("writes nothing and exits 0, also with unknown data, from a subfolder", () => {
    repo = makeTicketRepo();
    seedTicket(repo, { progress: null });
    const before = snapshot();
    const r = ticket(join(repo.project, "docs"), "status");
    expect(r.exitCode).toBe(0);
    expect(snapshot()).toEqual(before);
    expect(git(repo.project, "status", "--porcelain")).toBe("");
  });

  it("rejects unknown flags and a flag without a value with exit 2", () => {
    repo = makeTicketRepo();
    seedTicket(repo);
    for (const args of [["--bogus", "x"], ["--ticket"], ["extra"], ["--ticket", ID, "--ticket", ID]]) {
      const r = status(...args);
      expect(r.exitCode, args.join(" ")).toBe(2);
      expect(r.output).toContain("usage: maestro ticket status");
    }
    expect(status("--help").exitCode).toBe(0);
  });
});

describe("how the ticket id is found", () => {
  const dirs = (...ids: string[]): void => {
    for (const id of ids) seedTicket(repo, { id });
  };

  it("1: --ticket wins over the branch and the folders", () => {
    repo = makeTicketRepo();
    dirs("AAA-1", "BBB-2");
    git(repo.project, "checkout", "-b", "feat/AAA-1");
    expect(status("--ticket", "BBB-2").output).toContain("Wayfinder - BBB-2");
  });

  it("1: --ticket that does not match the pattern is exit 2; one without a folder is exit 1 and says to run init", () => {
    repo = makeTicketRepo();
    dirs("AAA-1");
    expect(status("--ticket", "aaa-1").exitCode).toBe(2);
    const r = status("--ticket", "ZZZ-9");
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("maestro ticket init");
  });

  it("2: the branch <prefix><id> picks the folder when several exist, case-sensitively", () => {
    repo = makeTicketRepo();
    dirs("AAA-1", "BBB-2");
    git(repo.project, "checkout", "-b", "feat/BBB-2");
    expect(status().output).toContain("Wayfinder - BBB-2");
    git(repo.project, "checkout", "-b", "feat/bbb-2");
    const r = status();
    expect(r.exitCode).toBe(2);
  });

  it("2: a detached HEAD skips the branch rule", () => {
    repo = makeTicketRepo();
    dirs("AAA-1", "BBB-2");
    git(repo.project, "checkout", "-b", "feat/BBB-2");
    git(repo.project, "checkout", "--detach");
    expect(status().exitCode).toBe(2);
  });

  it("2: a branch whose rest names a ticket without a folder falls through to the single folder", () => {
    repo = makeTicketRepo();
    dirs("AAA-1");
    git(repo.project, "checkout", "-b", "feat/ZZZ-9");
    expect(status().output).toContain("Wayfinder - AAA-1");
  });

  it("3: the single matching folder with an INDEX.md is used; _template, adr and folders without INDEX.md do not count", () => {
    repo = makeTicketRepo();
    dirs("AAA-1");
    mkdirSync(join(repo.project, "docs", "adr"));
    mkdirSync(join(repo.project, "docs", "tickets", "BBB-2"));
    writeFileSync(join(repo.project, "docs", "tickets", "BBB-2", "notes.md"), "x");
    expect(status().output).toContain("Wayfinder - AAA-1");
  });

  it("4: none or several is exit 2, lists the candidates and says to pass --ticket; nothing is guessed", () => {
    repo = makeTicketRepo();
    const none = status();
    expect(none.exitCode).toBe(2);
    expect(none.output).toContain("--ticket");
    dirs("AAA-1", "BBB-2");
    const many = status();
    expect(many.exitCode).toBe(2);
    expect(many.output).toContain("AAA-1");
    expect(many.output).toContain("BBB-2");
    expect(many.output).toContain("--ticket");
  });
});
