import { beforeAll, describe, expect, it } from "vitest";
import { rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import type { RunResult } from "./helpers-shell-guards";
import { configuredProject, fire, index, repository, setWorkflow, temporary, worktree, write } from "./helpers-workflow-guards";

const HOOK = "guard-approval-gate";
let main: string;
let tree: string;
let indexFile: string;

beforeAll(() => {
  main = configuredProject();
  tree = worktree(main, "feat/ABC-1");
  indexFile = write(join(tree, "docs", "tickets", "ABC-1", "INDEX.md"), index("DRAFT"));
});

const edit = (path: string, tool = "Write", cwd = main) =>
  fire(main, HOOK, tool, tool === "NotebookEdit" ? { notebook_path: path } : { file_path: path }, cwd);
const code = () => edit(join(tree, "src", "a.ts"));

function denied(r: RunResult, found: RegExp): void {
  expect(r.status, r.stderr).toBe(2);
  expect(r.stderr).toMatch(/guard-approval-gate: edit of .* refused\./);
  expect(r.stderr).toMatch(/Rule: .*APPROVED, IMPLEMENTING, VERIFYING, DONE/);
  expect(r.stderr).toContain(`Found: ${indexFile}: `);
  expect(r.stderr).toMatch(found);
  expect(r.stderr).toMatch(/Do: /);
}

function allowed(r: RunResult): void {
  expect(r.status, r.stderr).toBe(0);
  expect(r.stderr).toBe("");
  expect(r.stdout).toBe("");
}

describe("status of the ticket", () => {
  it.each(["APPROVED", "IMPLEMENTING", "VERIFYING", "DONE", '"APPROVED"'])("%s allows code edits", (status) => {
    write(indexFile, index(status));
    allowed(code());
  });

  it.each(["DRAFT", "ANALYSIS", "BLOCKED", "SOMETHING", "approved"])("%s refuses them", (status) => {
    write(indexFile, index(status));
    denied(code(), new RegExp(`status is ${status}`));
  });

  it("refuses a missing file, missing front matter, no status and broken YAML", () => {
    rmSync(indexFile);
    denied(code(), /missing or cannot be read/);
    write(indexFile, "# Ticket\nstatus: APPROVED\n");
    denied(code(), /no front matter/);
    write(indexFile, "---\ntitle: x\n---\n");
    denied(code(), /has no status/);
    write(indexFile, "---\nstatus: [\n---\n");
    denied(code(), /not valid YAML/);
    write(indexFile, index("DRAFT"));
  });
});

describe("what a ticket not yet approved may edit", () => {
  it.each(["Edit", "Write", "MultiEdit", "NotebookEdit"])("%s: refused in code, allowed in docs and how-to", (tool) => {
    denied(edit(join(tree, "src", "a.ts"), tool), /status is DRAFT/);
    allowed(edit(join(tree, "docs", "tickets", "ABC-1", "AUDIT.md"), tool));
    allowed(edit(join(tree, "how-to", "run.md"), tool));
  });

  it("refuses look-alike folders", () => {
    denied(edit(join(tree, "docs-old", "x.md")), /DRAFT/);
    denied(edit(join(tree, "src", "docs", "x.md")), /DRAFT/);
    denied(edit(join(tree, "README.md")), /DRAFT/);
  });

  it("is not led around the allowed folders by `..` or symlinks", () => {
    denied(edit(`${tree}/docs/../src/a.ts`), /DRAFT/);
    denied(edit(`${tree}/how-to/../src/a.ts`), /DRAFT/);
    symlinkSync(join(tree, "src"), join(tree, "docs", "link"));
    denied(edit(join(tree, "docs", "link", "a.ts")), /DRAFT/);
    symlinkSync(join(tree, "src", "new.ts"), join(tree, "docs", "dangling.ts"));
    denied(edit(join(tree, "docs", "dangling.ts")), /DRAFT/);
    const outside = temporary("guards-links-");
    symlinkSync(join(tree, "src"), join(outside, "src"));
    denied(edit(join(outside, "src", "a.ts")), /DRAFT/);
  });

  it("judges the tree holding the file, and leaves everything else alone", () => {
    denied(edit(join(tree, "src", "a.ts"), "Write", main), /DRAFT/);
    allowed(edit(join(main, "src", "a.ts"), "Write", tree));
    allowed(edit(join(temporary("guards-out-"), "x.ts"), "Write", tree));
    allowed(edit(join(process.env.HOME!, "guards-never-written.md"), "Write", tree));
    const foreign = repository();
    allowed(edit(join(foreign, "src", "a.ts"), "Write", tree));
  });

  it("does not judge shell commands", () => {
    allowed(fire(main, HOOK, "Bash", { command: "git commit -m x" }, tree));
  });
});

describe("when it does not act", () => {
  it("allows silently with no ticket folder, off a ticket branch and outside git", () => {
    allowed(edit(join(worktree(main, "feat/ABC-2"), "src", "a.ts")));
    const other = worktree(main, "chore/x");
    write(join(other, "docs", "tickets", "x", "INDEX.md"), index("DRAFT"));
    allowed(edit(join(other, "src", "a.ts")));
    allowed(edit(join(temporary("guards-nogit-"), "x.ts")));
  });

  it("allows silently with the workflow off, the config absent or unreadable", () => {
    const own = configuredProject();
    const branch = worktree(own, "feat/ABC-1");
    write(join(branch, "docs", "tickets", "ABC-1", "INDEX.md"), index("DRAFT"));
    const run = () => fire(own, HOOK, "Write", { file_path: join(branch, "src", "a.ts") });
    expect(run().status).toBe(2);
    for (const config of ["workflow:\n  enabled: false\n", "workflow: [\n"]) {
      setWorkflow(own, config);
      allowed(run());
    }
    rmSync(join(own, ".maestro", "config.yaml"));
    allowed(run());
  });

  it("looks for the ticket folder under docs.root", () => {
    const own = configuredProject();
    setWorkflow(own, "workflow:\n  enabled: true\n  docs:\n    root: records\n");
    const branch = worktree(own, "feat/ABC-1");
    write(join(branch, "records", "tickets", "ABC-1", "INDEX.md"), index("DRAFT"));
    const run = (path: string) => fire(own, HOOK, "Write", { file_path: join(branch, path) });
    expect(run("src/a.ts").status).toBe(2);
    expect(run("docs/a.md").status).toBe(2);
    allowed(run("records/tickets/ABC-1/AUDIT.md"));
  });
});
