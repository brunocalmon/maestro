import { beforeAll, describe, expect, it } from "vitest";
import { rmSync, symlinkSync } from "node:fs";
import { join, relative } from "node:path";
import { MCP_SHELL, MCP_SHELL_BATCH, TERMINAL, shellEvent, type RunResult } from "./helpers-shell-guards";
import { configuredProject, fire, git, repository, setWorkflow, temporary, worktree } from "./helpers-workflow-guards";

const HOOK = "guard-ticket-branch";
let main: string;
let ticket: string;
let other: string;

beforeAll(() => {
  main = configuredProject();
  ticket = worktree(main, "feat/ABC-1");
  other = worktree(main, "chore/cleanup");
});

const edit = (path: string, tool = "Write", cwd = main) =>
  fire(main, HOOK, tool, tool === "NotebookEdit" ? { notebook_path: path } : { file_path: path }, cwd);
const shell = (command: string, cwd = main, tool = "Bash") =>
  fire(main, HOOK, tool, shellEvent(tool, command).tool_input, cwd);

function denied(r: RunResult, found: RegExp): void {
  expect(r.status, r.stderr).toBe(2);
  expect(r.stderr).toMatch(/guard-ticket-branch: .* refused\./);
  expect(r.stderr).toMatch(/Rule: .*linked worktree/);
  expect(r.stderr).toMatch(/Found: .*HEAD: /);
  expect(r.stderr).toMatch(found);
  expect(r.stderr).toMatch(/Do: .*git worktree add/);
}

function allowed(r: RunResult): void {
  expect(r.status, r.stderr).toBe(0);
  expect(r.stderr).toBe("");
  expect(r.stdout).toBe("");
}

describe("file edits", () => {
  it.each(["Edit", "Write", "MultiEdit", "NotebookEdit"])("%s on the default branch is refused", (tool) => {
    denied(edit(join(main, "src", "a.ts"), tool), /branch main is the default branch/);
  });

  it.each(["Edit", "Write", "MultiEdit", "NotebookEdit"])("%s in a ticket worktree is allowed", (tool) => {
    allowed(edit(join(ticket, "src", "a.ts"), tool));
  });

  it("judges the repository holding the file, not the session's directory", () => {
    denied(edit(join(main, "new", "deep", "file.ts"), "Write", ticket), /default branch/);
    allowed(edit(join(ticket, "new", "deep", "file.ts"), "Write", main));
  });

  it("refuses a branch that is not a ticket branch, and a detached HEAD", () => {
    denied(edit(join(other, "src", "a.ts")), /branch chore\/cleanup is not a ticket branch/);
    const detached = worktree(main, "feat/ABC-2");
    git(detached, "checkout", "-q", "--detach");
    denied(edit(join(detached, "src", "a.ts")), /HEAD is detached/);
  });

  it("refuses a ticket branch checked out in the main checkout", () => {
    const own = configuredProject();
    git(own, "checkout", "-q", "-b", "feat/ABC-9");
    denied(fire(own, HOOK, "Write", { file_path: join(own, "x.ts") }), /main checkout, not in a linked worktree/);
  });

  it("takes the default branch from origin/HEAD, even when it looks like a ticket branch", () => {
    const own = configuredProject();
    const tree = worktree(own, "feat/REL-1");
    git(own, "update-ref", "refs/remotes/origin/feat/REL-1", "HEAD");
    git(own, "symbolic-ref", "refs/remotes/origin/HEAD", "refs/remotes/origin/feat/REL-1");
    denied(fire(own, HOOK, "Write", { file_path: join(tree, "x.ts") }), /is the default branch/);
  });

  it("allows files outside the project and its worktrees", () => {
    allowed(edit(join(temporary("guards-out-"), "note.md")));
    allowed(edit(join(process.env.HOME!, "guards-never-written.md")));
    allowed(edit(join(repository(), "src", "a.ts")));
  });

  it("is not led out or in by `..` and symlinks", () => {
    const outside = temporary("guards-links-");
    symlinkSync(join(main, "src"), join(outside, "into-main"));
    denied(edit(join(outside, "into-main", "a.ts")), /default branch/);
    // Lexically this stays in the ticket tree; following the link it lands in main.
    symlinkSync(join(main, "src"), join(ticket, "lib"));
    denied(edit(`${ticket}/lib/../src/a.ts`), /default branch/);
    symlinkSync(join(main, "src", "a.ts"), join(ticket, "back-to-main.ts"));
    denied(edit(join(ticket, "back-to-main.ts")), /default branch/);
    denied(edit(`${ticket}/${relative(ticket, join(main, "src", "a.ts"))}`), /default branch/);
  });
});

describe("commits", () => {
  it.each(["Bash", TERMINAL, MCP_SHELL, MCP_SHELL_BATCH])("%s: refused on the default branch", (tool) => {
    denied(shell("git add . && git commit -m x", main, tool), /default branch/);
    allowed(shell("git commit -m x", ticket, tool));
  });

  it("reads every entry of commands[], plain or labelled", () => {
    denied(fire(main, HOOK, MCP_SHELL_BATCH, { commands: ["ls", { label: "c", command: "git commit -m x" }] }), /default branch/);
  });

  it("judges the directory the commit runs in", () => {
    for (const command of [
      `git -C ${main} commit -m x`,
      `cd ${main} && git commit -m x`,
      `cd "${main}"; git add -A; git commit -m x`,
      `(cd ${ticket} && true); git -C ${main} commit -m x`,
      `D=${main}; git -C "$D" commit -m x`,
      `git --git-dir=${main}/.git commit -m x`,
      `git -c user.name=x -C ${main} --no-pager commit -m x`,
      `bash -c 'cd ${main} && git commit -m x'`,
      `echo "$(git -C ${main} commit -m x)"`,
      `bash <<'EOF'\ncd ${main}\ngit commit -m x\nEOF`,
      `if true; then GIT_PAGER=cat env git -C ${main} commit -m x; fi`,
    ]) {
      denied(shell(command, ticket), /default branch/);
    }
    allowed(shell(`git -C ${ticket} commit -m x`));
    allowed(shell(`cd ${ticket} && git commit -m x`));
    allowed(shell(`(cd ${ticket} && git commit -m x)`));
    denied(shell(`(cd ${ticket} && true) && git commit -m x`), /default branch/);
  });

  it("allows a commit that is only mentioned", () => {
    for (const command of [
      'echo "git commit -m x"',
      "grep -rn 'git commit' .",
      'echo done # then git commit',
      "cat <<'EOF' > /dev/null\ngit commit -m x\nEOF",
      'printf "%s\\n" "a && git commit"',
      "git log --grep=commit",
    ]) {
      allowed(shell(command));
    }
  });

  it("allows git worktree add, also followed by a commit in the new tree", () => {
    allowed(shell("git worktree add ../tree-x -b feat/ABC-3"));
    allowed(shell("git worktree add ../tree-x -b feat/ABC-3 && cd ../tree-x && git commit --allow-empty -m x"));
  });

  it("allows commits in a repository that is not the project", () => {
    allowed(shell(`git -C ${repository()} commit --allow-empty -m x`));
  });
});

describe("when it does not act", () => {
  const both = (project: string) => [
    fire(project, HOOK, "Write", { file_path: join(project, "src", "a.ts") }),
    fire(project, HOOK, "Bash", { command: "git commit -m x" }),
  ];

  it("allows silently with the workflow off, the config absent or unreadable", () => {
    const own = configuredProject();
    for (const config of ["workflow:\n  enabled: false\n", "workflow: [\n", "{}\n"]) {
      setWorkflow(own, config);
      both(own).forEach(allowed);
    }
    const absent = configuredProject();
    rmSync(join(absent, ".maestro", "config.yaml"));
    both(absent).forEach(allowed);
  });

  it("allows silently outside a git repository", () => {
    allowed(edit(join(temporary("guards-nogit-"), "a.ts")));
    allowed(shell("git commit -m x", temporary("guards-nogit-")));
  });

  it("uses the configured prefix and pattern", () => {
    const own = configuredProject();
    setWorkflow(own, "workflow:\n  enabled: true\n  ticket:\n    branch_prefix: work/\n    pattern: '[0-9]+'\n");
    const tree = worktree(own, "work/42");
    const wrong = worktree(own, "work/42-extra");
    allowed(fire(own, HOOK, "Write", { file_path: join(tree, "x.ts") }));
    denied(fire(own, HOOK, "Write", { file_path: join(wrong, "x.ts") }), /not a ticket branch/);
  });
});
