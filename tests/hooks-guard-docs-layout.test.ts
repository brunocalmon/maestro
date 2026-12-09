import { beforeAll, describe, expect, it } from "vitest";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runScript, MCP_SHELL, type RunResult } from "./helpers-shell-guards";
import { configuredProject, ENABLED, installed, setWorkflow, write } from "./helpers-workflow-guards";
import { KINDS } from "../src/docs/layout";

const HOOK = "guard-docs-layout";
let root: string;

beforeAll(() => {
  root = configuredProject();
  mkdirSync(join(root, "docs", "tickets"), { recursive: true });
  mkdirSync(join(root, "docs", "oldstuff"), { recursive: true });
  writeFileSync(join(root, "docs", "loose.txt"), "x");
});

const fire = (tool: string, input: Record<string, unknown>, cwd = root): RunResult =>
  runScript(installed(root, HOOK), { session_id: "s", cwd, tool_name: tool, tool_input: input }, root);
const sh = (command: string, cwd = root) => fire("Bash", { command }, cwd);

function allowed(r: RunResult): void {
  expect(r.status, r.stderr).toBe(0);
  expect(r.stderr).toBe("");
  expect(r.stdout).toBe("");
}

function refused(r: RunResult): string {
  expect(r.status, r.stderr).toBe(2);
  expect(r.stderr).toContain("guard-docs-layout:");
  return r.stderr;
}

describe("the file tools", () => {
  it("refuse a new file in a folder outside the ten kinds, naming the ten kinds", () => {
    for (const tool of ["Write", "Edit", "MultiEdit"]) {
      const message = refused(fire(tool, { file_path: join(root, "docs", "runbooks", "a.md") }));
      for (const kind of KINDS) expect(message).toContain(kind);
      expect(message).toContain("docs/runbooks/");
      expect(message).toContain("ADR");
    }
  });

  it("refuse a new loose file at the docs root, except README.md", () => {
    refused(fire("Write", { file_path: join(root, "docs", "notes.md") }));
    allowed(fire("Write", { file_path: join(root, "docs", "README.md") }));
  });

  it("allow everything inside a kind, each of the ten kinds, and a relative path", () => {
    for (const kind of KINDS) allowed(fire("Write", { file_path: join(root, "docs", kind, "deep", "a.md") }));
    allowed(fire("Write", { file_path: "docs/rfcs/new/a.md" }));
    refused(fire("Write", { file_path: "docs/runbooks/a.md" }));
  });

  it("do not judge what already exists, nor files outside the docs root", () => {
    allowed(fire("Edit", { file_path: join(root, "docs", "oldstuff", "a.md") }));
    allowed(fire("Edit", { file_path: join(root, "docs", "loose.txt") }));
    allowed(fire("Write", { file_path: join(root, "src", "docs", "x", "a.md") }));
    allowed(fire("Write", { file_path: join(root, "other", "a.md") }));
  });
});

describe("the shell", () => {
  it("refuses mkdir, mv, cp and git mv whose destination is directly under the docs root", () => {
    for (const command of [
      "mkdir docs/runbooks", "mkdir -p docs/runbooks/a/b", "mkdir -m 755 docs/runbooks", "mv src/a.ts docs/runbooks",
      "cp -r src docs/runbooks", "git mv src/a.ts docs/runbooks", "git -C . mv src/a.ts docs/runbooks",
      "cd docs && mkdir runbooks", "mv -t docs src", "cp src/a.ts docs/", "mv src/a.ts docs/notes.md", `bash -c 'mkdir docs/runbooks'`,
      "mkdir -p docs/tickets docs/runbooks",
    ]) {
      const message = refused(sh(command));
      for (const kind of KINDS) expect(message, command).toContain(kind);
    }
    refused(fire("mcp__x__execute_shell", { command: "mkdir docs/runbooks" }));
    refused(fire(MCP_SHELL, { command: "mkdir docs/runbooks" }));
  });

  it("allows what is inside a kind, a kind itself, README.md, what exists, and unrelated commands", () => {
    for (const command of [
      "mkdir -p docs/rfcs/0001", "mkdir docs/rfcs", "mkdir docs/adr", "mv src/a.ts docs/tickets", "mv src/a.ts docs/tickets/",
      "cp src/a.ts docs/prds/a.ts", "git mv src/a.ts docs/workflow/a.ts", "cp README.md docs/README.md", "mkdir docs/oldstuff/sub",
      "mv src/a.ts docs/oldstuff", "mkdir -p src/docs/x", "ls docs", "echo hi > docs/x", "mkdir $UNKNOWN/runbooks", "mkdir 'docs/rfcs'",
      "git status", "mv docs/oldstuff docs/tickets",
    ]) allowed(sh(command));
  });

  it("follows the configured docs.root and docs.adr", () => {
    setWorkflow(root, `${ENABLED}  docs:\n    root: records\n    adr: records/decisions\n`);
    try {
      refused(sh("mkdir records/runbooks"));
      allowed(sh("mkdir records/decisions"));
      allowed(sh("mkdir records/rfcs"));
      allowed(sh("mkdir docs/runbooks"));
      refused(fire("Write", { file_path: join(root, "records", "x", "a.md") }));
    } finally {
      setWorkflow(root, ENABLED);
    }
  });

  it("is silent with the workflow off", () => {
    setWorkflow(root, "workflow:\n  enabled: false\n");
    try {
      allowed(sh("mkdir docs/runbooks"));
      allowed(fire("Write", { file_path: join(root, "docs", "runbooks", "a.md") }));
    } finally {
      setWorkflow(root, ENABLED);
    }
  });
});

describe("a repository that is not the project", () => {
  it("is not judged", () => {
    const other = write(join(root, "..", "x-docs-other", "a.md"), "x");
    allowed(fire("Write", { file_path: other }));
  });
});
