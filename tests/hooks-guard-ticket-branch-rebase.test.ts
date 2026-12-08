import { beforeAll, describe, expect, it } from "vitest";
import { join } from "node:path";
import { shellEvent, type RunResult } from "./helpers-shell-guards";
import { configuredProject, fire, git, worktree, write } from "./helpers-workflow-guards";

let main: string;

beforeAll(() => {
  main = configuredProject();
});

const edit = (dir: string) => fire(main, "guard-ticket-branch", "Edit", { file_path: join(dir, "src", "a.ts") });
const commit = (dir: string) => fire(main, "guard-ticket-branch", "Bash", shellEvent("Bash", "git commit -m x").tool_input, dir);

function denied(r: RunResult): void {
  expect(r.status, r.stderr).toBe(2);
  expect(r.stderr).toContain("HEAD is detached");
}

function change(dir: string, content: string): void {
  write(join(dir, "src", "a.ts"), content);
  git(dir, "commit", "-q", "-am", content);
}

/** Leaves `dir`, on `branch`, in a rebase stopped by a conflict. */
function conflict(dir: string, branch: string, ...flags: string[]): void {
  const base = `base-${branch.replaceAll("/", "-")}`;
  git(dir, "branch", base);
  change(dir, `ours ${branch}`);
  git(dir, "checkout", "-q", "-b", `${base}-tmp`, base);
  change(dir, `theirs ${branch}`);
  git(dir, "checkout", "-q", branch);
  expect(() => git(dir, "rebase", ...flags, `${base}-tmp`)).toThrow();
  expect(git(dir, "status", "--porcelain")).toContain("UU src/a.ts");
}

describe("edits during a rebase", () => {
  it.each([["--merge", "feat/RB-1"], ["--apply", "feat/RB-2"]])("are allowed in a ticket worktree (%s), commits are not", (flag, branch) => {
    const tree = worktree(main, branch);
    conflict(tree, branch, flag);
    const r = edit(tree);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stderr).toBe("");
    denied(commit(tree));
    git(tree, "rebase", "--abort");
    git(tree, "checkout", "-q", "--detach");
    denied(edit(tree));
  });

  it("are refused when the branch being rebased is not a ticket branch", () => {
    const tree = worktree(main, "chore/rb");
    conflict(tree, "chore/rb");
    denied(edit(tree));
  });

  it("are refused in the main checkout", () => {
    const own = configuredProject();
    git(own, "checkout", "-q", "-b", "feat/RB-3");
    conflict(own, "feat/RB-3");
    denied(fire(own, "guard-ticket-branch", "Edit", { file_path: join(own, "src", "a.ts") }));
  });
});
