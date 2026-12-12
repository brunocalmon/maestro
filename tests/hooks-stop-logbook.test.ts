import { beforeAll, describe, expect, it } from "vitest";
import { appendFileSync, renameSync, rmSync, utimesSync } from "node:fs";
import { join } from "node:path";
import { runScript, type RunResult } from "./helpers-shell-guards";
import { ENABLED, configuredProject, git, installed, repository, setWorkflow, temporary, worktree, write } from "./helpers-workflow-guards";

let main: string;
let count = 0;

beforeAll(() => {
  main = configuredProject();
});

const stop = (cwd: string, extra: Record<string, unknown> = {}, project = main): RunResult =>
  runScript(installed(project, "stop-logbook"), { session_id: "s", hook_event_name: "Stop", stop_hook_active: false, cwd, ...extra }, project);

function blocked(r: RunResult, found: RegExp): void {
  expect(r.status, r.stderr).toBe(2);
  expect(r.stderr).toContain("stop-logbook: end of turn refused, once.");
  expect(r.stderr).toMatch(/Rule: .*LOGBOOK\.md/);
  expect(r.stderr).toMatch(/Found: .*LOGBOOK\.md/);
  expect(r.stderr).toMatch(found);
  expect(r.stderr).toMatch(/Do: append .*LOGBOOK\.md/);
}

function allowed(r: RunResult): void {
  expect(r.status, r.stderr).toBe(0);
  expect(r.stderr).toBe("");
  expect(r.stdout).toBe("");
}

const commit = (dir: string, message = "work") => {
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", message);
};
const age = (path: string, seconds: number) => {
  const time = new Date(Date.now() - seconds * 1000);
  utimesSync(path, time, time);
};
/** Lets the file system clock, which is coarse, move on. */
const tick = () => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 30);

/** A ticket worktree with its folder and logbook committed. */
function ticket(): { tree: string; logbook: string; code: string } {
  const id = `ABC-${++count}`;
  const tree = worktree(main, `feat/${id}`);
  const logbook = write(join(tree, "docs", "tickets", id, "LOGBOOK.md"), "# Logbook\n");
  commit(tree, "open ticket");
  return { tree, logbook, code: join(tree, "src", "a.ts") };
}

describe("where it acts", () => {
  it("allows off a ticket branch, without the ticket folder, and outside git", () => {
    write(join(main, "dirty.txt"), "x");
    allowed(stop(main));
    rmSync(join(main, "dirty.txt"));
    const bare = worktree(main, "feat/NOFOLDER-1");
    write(join(bare, "new.txt"), "x");
    allowed(stop(bare));
    const other = worktree(main, "chore/x");
    write(join(other, "docs", "tickets", "x", "new.txt"), "x");
    allowed(stop(other));
    allowed(stop(temporary("stop-nogit-")));
  });

  it("allows with the workflow off", () => {
    const project = configuredProject();
    const tree = worktree(project, "feat/OFF-1");
    write(join(tree, "docs", "tickets", "OFF-1", "INDEX.md"), "x");
    blocked(stop(tree, {}, project), /is missing/);
    setWorkflow(project, "workflow:\n  enabled: false\n");
    allowed(stop(tree, {}, project));
    setWorkflow(project, ENABLED);
  });

  it("allows a repository that is not the project's", () => {
    const foreign = repository();
    git(foreign, "checkout", "-q", "-b", "feat/ABC-1");
    write(join(foreign, "docs", "tickets", "ABC-1", "new.txt"), "x");
    allowed(stop(foreign));
  });
});

describe("uncommitted work", () => {
  it("allows a clean tree with the logbook up to date", () => {
    allowed(stop(ticket().tree));
  });

  it("blocks a file newer than the logbook, once, and allows after the logbook is written", () => {
    const { tree, logbook, code } = ticket();
    age(logbook, 60);
    write(code, "changed");
    blocked(stop(tree), /uncommitted changes newer than .*: src\/a\.ts/);
    blocked(stop(join(tree, "src")), /src\/a\.ts/);
    allowed(stop(tree, { stop_hook_active: true }));
    write(logbook, "# Logbook\n- done\n");
    allowed(stop(tree));
  });

  it("counts untracked files, not ignored ones, and names only a few", () => {
    const { tree, logbook } = ticket();
    write(join(tree, ".gitignore"), "*.log\n");
    commit(tree, "ignore");
    write(logbook, "# Logbook\n- ignore\n");
    commit(tree, "record");
    age(logbook, 60);
    write(join(tree, "out.log"), "x");
    allowed(stop(tree));
    for (const n of [1, 2, 3, 4, 5]) write(join(tree, "new", `f${n}`), "x");
    blocked(stop(tree), /new\/f1, new\/f2, new\/f3 and 2 more/);
  });

  it.each([
    ["a deletion", (t: string) => rmSync(join(t, "src", "a.ts"))],
    ["a staged deletion", (t: string) => git(t, "rm", "-q", "src/a.ts")],
    ["a rename", (t: string) => git(t, "mv", "src/a.ts", "src/b.ts")],
    ["a plain move", (t: string) => renameSync(join(t, "src", "a.ts"), join(t, "src", "b.ts"))],
  ])("counts %s, until the logbook is written after it", (_, change) => {
    const { tree, logbook, code } = ticket();
    age(code, 120);
    age(logbook, 60);
    tick();
    change(tree);
    blocked(stop(tree), /src\/[ab]\.ts/);
    tick();
    write(logbook, "# Logbook\n- moved\n");
    allowed(stop(tree));
  });

  it("blocks a missing logbook with changes present, a deleted one included", () => {
    const { tree, logbook } = ticket();
    rmSync(logbook);
    blocked(stop(tree), /LOGBOOK\.md is missing/);
  });
});

describe("committed work", () => {
  it("blocks code committed after the last commit of the logbook, until it is recorded", () => {
    const { tree, logbook, code } = ticket();
    write(code, "changed");
    commit(tree);
    blocked(stop(tree), /commits of feat\/ABC-\d+ changed files after .*: src\/a\.ts/);
    write(logbook, "# Logbook\n- code\n");
    allowed(stop(tree));
    commit(tree, "record");
    allowed(stop(tree));
  });

  it("allows code and logbook committed together", () => {
    const { tree, logbook, code } = ticket();
    write(code, "changed");
    write(logbook, "# Logbook\n- code\n");
    commit(tree);
    allowed(stop(tree));
  });

  it("blocks commits on a branch that never touched the logbook", () => {
    const tree = worktree(main, "feat/NEW-1");
    write(join(tree, "docs", "tickets", "NEW-1", "INDEX.md"), "x");
    commit(tree);
    blocked(stop(tree), /docs\/tickets\/NEW-1\/INDEX\.md/);
  });

  it("does not count what the default branch brings in by a merge", () => {
    const own = configuredProject();
    const tree = worktree(own, "feat/MRG-1");
    write(join(tree, "docs", "tickets", "MRG-1", "LOGBOOK.md"), "# Logbook\n");
    commit(tree);
    write(join(own, "other.txt"), "x");
    git(own, "add", "other.txt");
    git(own, "commit", "-q", "-m", "other");
    git(tree, "merge", "-q", "--no-edit", "main");
    allowed(stop(tree, {}, own));
  });
});

describe("the Records line of the last entry", () => {
  const entry = (date: string, ...lines: string[]) => `\n## ${date} — work\n\n${lines.join("\n")}\n`;
  const log = (...entries: string[]) => `# Logbook\n${entries.join("")}`;
  const refused = (r: RunResult): void => {
    expect(r.status, r.stderr).toBe(2);
    expect(r.stderr).toContain("stop-logbook: end of turn refused, once.");
    expect(r.stderr).toMatch(/Found: .*LOGBOOK\.md:\d+: the last entry has no valid Records line/);
    expect(r.stderr).toContain("`- Records: <path>, <path>`");
    expect(r.stderr).toContain("`- Records: none: <reason>`");
  };

  it("blocks recorded work whose last entry lacks it, once, and allows each accepted form", () => {
    const { tree, logbook, code } = ticket();
    write(code, "changed");
    tick();
    write(logbook, log(entry("2026-01-01", "- Records: none: old"), entry("2026-01-02", "done")));
    refused(stop(tree));
    allowed(stop(tree, { stop_hook_active: true }));
    for (const bad of ["- Records: none:", "- Records: <path>", "```\n- Records: none: fenced\n```"]) {
      write(logbook, log(entry("2026-01-02", bad)));
      refused(stop(tree));
    }
    for (const bad of ["- Records: nothing", "- Records: n/a", "- Records: pending", "- Records: `src/a.ts`, docs/gone.md", "- Records: src"]) {
      write(logbook, log(entry("2026-01-02", bad)));
      const r = stop(tree);
      refused(r);
      allowed(stop(tree, { stop_hook_active: true }));
    }
    for (const good of ["- Records: none: nothing produced", "- Records: `src/a.ts`"]) {
      write(logbook, log(entry("2026-01-01", "no field"), entry("2026-01-02", good)));
      allowed(stop(tree));
    }
  });

  it.each([
    ["an invalid path", (_: string) => {}],
    ["a moved path", (tree: string) => renameSync(join(tree, "docs", "a.md"), join(tree, "docs", "b.md"))],
  ])("allows once a new line is appended to the entry that has %s", (kind, move) => {
    const { tree, logbook, code } = ticket();
    const moved = kind === "a moved path";
    if (moved) write(join(tree, "docs", "a.md"), "# A\n");
    write(code, "changed");
    tick();
    write(logbook, log(entry("2026-01-02", moved ? "- Records: docs/a.md" : "- Records: docs/gone.md")));
    move(tree);
    refused(stop(tree));
    allowed(stop(tree, { stop_hook_active: true }));
    tick();
    appendFileSync(logbook, `- Records: ${moved ? "[b](docs/b.md#top)" : "src/a.ts"}\n`);
    allowed(stop(tree));
  });

  it("blocks it when work and logbook are committed", () => {
    const { tree, logbook, code } = ticket();
    write(code, "changed");
    write(logbook, log(entry("2026-01-02", "done")));
    commit(tree);
    refused(stop(tree));
  });

  it("allows a branch that did nothing, whatever the logbook it inherited says", () => {
    const own = configuredProject();
    write(join(own, "docs", "tickets", "OLD-1", "LOGBOOK.md"), log(entry("2026-01-01", "no field")));
    git(own, "add", "docs");
    git(own, "commit", "-q", "-m", "old ticket");
    allowed(stop(worktree(own, "feat/OLD-1"), {}, own));
  });

  it("names the field when it blocks work that is not recorded at all", () => {
    const { tree, logbook, code } = ticket();
    age(logbook, 60);
    write(code, "changed");
    const r = stop(tree);
    blocked(r, /src\/a\.ts/);
    expect(r.stderr).toContain("`- Records:");
  });
});
