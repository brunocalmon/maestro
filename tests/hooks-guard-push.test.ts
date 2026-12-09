import { beforeAll, describe, expect, it } from "vitest";
import { join } from "node:path";
import { MCP_SHELL, MCP_SHELL_BATCH, runScript, TERMINAL, type RunResult } from "./helpers-shell-guards";
import { configuredProject, ENABLED, installed, repository, setWorkflow, temporary, worktree, write } from "./helpers-workflow-guards";

const HOOK = "guard-push";
let main: string;
let tree: string;
let indexFile: string;

beforeAll(() => {
  main = configuredProject();
  tree = worktree(main, "feat/ABC-1");
  indexFile = join(tree, "docs", "tickets", "ABC-1", "INDEX.md");
});

const ticket = (front: string) => write(indexFile, `---\n${front}\n---\n`);

const fire = (tool: string, input: Record<string, unknown>, cwd = tree, permission_mode = "default"): RunResult =>
  runScript(installed(main, HOOK), { session_id: "s", cwd, permission_mode, tool_name: tool, tool_input: input }, main);
const sh = (command: string, cwd = tree) => fire("Bash", { command }, cwd);

function allowed(r: RunResult): void {
  expect(r.status, r.stderr).toBe(0);
  expect(r.stderr).toBe("");
  expect(r.stdout).toBe("");
}

function asked(r: RunResult): string {
  expect(r.status, r.stderr).toBe(0);
  expect(r.stdout, "no decision").not.toBe("");
  const out = JSON.parse(r.stdout).hookSpecificOutput;
  expect(out.permissionDecision).toBe("ask");
  expect(out.permissionDecisionReason).toContain("guard-push: git push in mode local: a person has to confirm it.");
  return out.permissionDecisionReason;
}

describe("the mode", () => {
  beforeAll(() => setWorkflow(main, `${ENABLED}  mode: full\n`));

  it("is the ticket's on a ticket branch, whatever workflow.mode says", () => {
    ticket("mode: local\nstatus: DRAFT");
    expect(asked(sh("git push"))).toContain(`Found: mode local, from ${indexFile}.`);
    setWorkflow(main, `${ENABLED}  mode: local\n`);
    ticket("mode: full\nstatus: DRAFT");
    allowed(sh("git push"));
    ticket("mode: full");
    allowed(sh("git push"));
    setWorkflow(main, `${ENABLED}  mode: full\n`);
  });

  it("is workflow.mode on any other branch and when the ticket's cannot be read", () => {
    ticket("mode: local\nstatus: DRAFT");
    allowed(sh("git push", main));
    for (const front of ["status: DRAFT", "mode: other", "mode: ["]) {
      ticket(front);
      allowed(sh("git push"));
    }
    setWorkflow(main, `${ENABLED}  mode: local\n`);
    for (const dir of [tree, main]) expect(asked(sh("git push", dir))).toContain("from workflow.mode in ");
    setWorkflow(main, `${ENABLED}  mode: full\n`);
  });

  it("is local when none is set", () => {
    setWorkflow(main, ENABLED);
    expect(asked(sh("git push", main))).toContain("local when not set");
    setWorkflow(main, `${ENABLED}  mode: full\n`);
  });

  it("does not matter with the workflow off", () => {
    setWorkflow(main, "workflow:\n  enabled: false\n  mode: local\n");
    allowed(sh("git push", main));
    setWorkflow(main, `${ENABLED}  mode: full\n`);
  });
});

describe("finding a push in mode local", () => {
  beforeAll(() => {
    setWorkflow(main, ENABLED);
    ticket("mode: local\nstatus: DRAFT");
  });

  it.each([
    "git push",
    "git push origin main",
    "git push --force-with-lease",
    "true && git push",
    "git status; git push",
    "git status\ngit push",
    "if true; then git push; fi",
    "(git push)",
    "GIT_TRACE=1 git push",
    "sudo env A=1 git push",
    "timeout 5 git push",
    "/usr/bin/git push",
    "git -C . push",
    "git -c a.b=c --no-pager push",
    "bash -c 'git push'",
    'echo "$(git push)"',
    'cd "$SOMEWHERE_UNKNOWN" && git push',
    "git push --dry-run --no-dry-run",
    "git push -o -n",
    "git push --push-option --dry-run",
    "git push -- --dry-run",
  ])("asks for %j", (command) => {
    asked(sh(command));
  });

  it.each([
    "git status",
    "git stash push",
    "git push --dry-run",
    "git push -n origin main",
    "git push -fn",
    "git push --help",
    'git commit -m "then git push"',
    "echo git push",
    "echo 'x; git push'",
    "grep -r 'git push' .",
    "# git push",
  ])("passes %j", (command) => {
    allowed(sh(command));
  });

  it("reads every shell tool and each command of a batch", () => {
    asked(fire(MCP_SHELL, { language: "shell", code: "git push" }));
    asked(fire(TERMINAL, { command: "git push" }));
    asked(fire(MCP_SHELL_BATCH, { commands: ["ls", "git push"] }));
    asked(fire(MCP_SHELL_BATCH, { commands: [{ command: "git push" }] }));
    allowed(fire(MCP_SHELL_BATCH, { commands: ["ls", "echo git push"] }));
  });

  it("refuses where there is no prompt", () => {
    const r = fire("Bash", { command: "git push" }, tree, "bypassPermissions");
    expect(r.status).toBe(2);
    expect(r.stdout).toBe("");
    expect(r.stderr).toContain("a person has to confirm it");
  });
});

describe("a push through another directory", () => {
  it("is judged by the branch of that directory", () => {
    setWorkflow(main, `${ENABLED}  mode: full\n`);
    ticket("mode: local\nstatus: DRAFT");
    asked(sh(`git -C ${tree} push`, main));
    asked(sh(`cd ${tree} && git push`, main));
    asked(sh(`git --git-dir=${join(main, ".git", "worktrees", "tree")} --work-tree=${tree} push`, main));
    allowed(sh(`git -C ${main} push`));
    allowed(sh(`git -C ${repository()} push`));
    setWorkflow(main, ENABLED);
    ticket("mode: full\nstatus: DRAFT");
    allowed(sh(`git -C ${tree} push`, main));
    asked(sh(`git -C ${main} push`));
    asked(sh(`git -C ${repository()} push`));
    asked(sh(`git -C ${temporary("guards-plain-")} push`));
  });
});
