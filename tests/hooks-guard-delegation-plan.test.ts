import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { entriesFor, readSettings } from "./helpers-hooks";
import type { RunResult } from "./helpers-shell-guards";
import { ENABLED, configuredProject, fire, git, setWorkflow, temporary, worktree, write } from "./helpers-workflow-guards";

const HOOK = "guard-delegation-plan";
const TEMPLATE = readFileSync(resolve(__dirname, "..", "resources", "templates", "AUDIT.md"), "utf8");

const HEADER = "| Agent | Task | Chosen model |\n|---|---|---|";
const ROW = "| executor | add the guard | sonnet |";
const plan = (decision: string, rows = ROW): string =>
  `# Audit\n\n## Orchestration plan\n\n${HEADER}\n${rows}\n\n**Date:** 2026-01-01\n**Decision:** ${decision}\n`;

function ticket(audit: string | null, yaml = ENABLED): { project: string; tree: string; file: string } {
  const project = configuredProject();
  setWorkflow(project, yaml);
  const tree = worktree(project, "feat/AB-1");
  const file = join(tree, "docs", "tickets", "AB-1", "AUDIT.md");
  if (audit !== null) write(file, audit);
  return { project, tree, file };
}

const delegate = (project: string, cwd: string, type: string | undefined, extra: Record<string, unknown> = {}): RunResult =>
  fire(project, HOOK, "Agent", { subagent_type: type, prompt: "brief", ...extra }, cwd);

const allowed = (r: RunResult) => {
  expect(r).toMatchObject({ status: 0, stdout: "", stderr: "" });
};

const refused = (r: RunResult, file: string, found: RegExp) => {
  expect(r.status).toBe(2);
  expect(r.stderr).toMatch(new RegExp(`${HOOK}: delegation to \\S+ refused\\.`));
  const line = r.stderr.split("\n").find((l) => l.startsWith("Found: "))!;
  expect(line).toContain(file);
  expect(line).toMatch(found);
  expect(r.stderr).toMatch(/^Do: present the orchestration plan to the person .*record their decision/m);
};

describe("guard-delegation-plan judges the plan of the ticket", () => {
  const { project, tree, file } = ticket(null);
  const call = (audit: string, type = "executor") => {
    write(file, audit);
    return delegate(project, tree, type);
  };

  it("refuses without an AUDIT.md or without the ticket folder", () => {
    rmSync(join(tree, "docs"), { recursive: true, force: true });
    refused(delegate(project, tree, "executor"), file, /missing or cannot be read/);
  });

  it("names the migrate dry run when the ticket is still at <docs.root>/<ticket>/", () => {
    rmSync(join(tree, "docs"), { recursive: true, force: true });
    write(join(tree, "docs", "AB-1", "INDEX.md"), "---\nticket: AB-1\n---\n");
    refused(delegate(project, tree, "executor"), file, /maestro docs migrate --dry-run/);
  });

  it.each(["executor", "antagonist"])("refuses the %s on the unfilled template", (type) => {
    refused(call(TEMPLATE, type), file, /no filled row/);
  });

  it.each([
    "approved", "Approved, by Bruno", "APPROVED", "approved. Go", "approved; later", "approved: yes", "approved— go", "approved — go", "approved—go", "Approved — go", "approved  —  go",
    "approved by the human on 2026-12-09", "approved on 2026-12-09", "Approved per the plan",
  ])("allows the decision %j", (decision) => {
    allowed(call(plan(decision)));
  });

  it.each([
    "not approved", "Not approved, by the human", "pending", "<approved / not approved, by the human>", "",
    "approved-not", "approved? no", "approvedish", "approved but not yet", "approved (2026-01-01)", "approved bypass", "approved -- go", "approved - go", "approved -not",
  ])(
    "refuses the decision %j",
    (decision) => {
      refused(call(plan(decision)), file, /Decision/);
    },
  );

  it("finds a plan under a heading on line 1 of a file that starts with a BOM", () => {
    allowed(call(`\uFEFF${plan("approved").replace(/^# Audit\n\n/, "")}`));
    refused(call(`\uFEFF${plan("not approved").replace(/^# Audit\n\n/, "")}`), file, /not approved/);
  });

  it("refuses a plan without a Decision line", () => {
    refused(call(plan("approved").replace(/^\*\*Decision.*$/m, "")), file, /no "\*\*Decision:\*\*" line/);
  });

  it.each([
    ["no row", ""],
    ["a placeholder row", "| <executor / antagonist> | <task> | <model> |"],
    ["a row partly filled in", "| executor | <task> | <model> |"],
    ["an empty row", "|  |  |  |"],
    ["a commented row", `<!--\n${ROW}\n-->`],
  ])("refuses a table with %s", (_, rows) => {
    refused(call(plan("approved", rows)), file, /no filled row/);
  });

  it("takes neither the header nor a row of another section", () => {
    refused(call(`${plan("approved", "")}\n## Round 1 — analysis\n\n${HEADER}\n${ROW}\n`), file, /no filled row/);
  });

  it("refuses without the section, or with it only in a fenced block", () => {
    refused(call(plan("approved").replace("## Orchestration plan", "## Plan")), file, /no "## Orchestration plan" section/);
    refused(call(`\`\`\`\n${plan("approved")}\`\`\`\n`), file, /no "## Orchestration plan" section/);
  });

  it("judges the last section and its last decision", () => {
    refused(call(`${plan("approved")}\n${plan("not approved")}`), file, /not approved/);
    allowed(call(`${plan("not approved")}\n${plan("approved")}`));
    refused(call(`${plan("approved")}**Decision:** not approved\n`), file, /not approved/);
  });

  it("refuses an AUDIT.md that cannot be read", () => {
    write(file, plan("approved"));
    chmodSync(file, 0o000);
    try {
      refused(delegate(project, tree, "executor"), file, /missing or cannot be read/);
    } finally {
      chmodSync(file, 0o600);
    }
  });

  it("refuses an AUDIT.md that is a FIFO, without hanging", () => {
    rmSync(file, { force: true });
    execFileSync("mkfifo", [file]);
    try {
      const started = Date.now();
      refused(delegate(project, tree, "executor"), file, /missing or cannot be read/);
      expect(Date.now() - started).toBeLessThan(8000);
    } finally {
      rmSync(file, { force: true });
    }
  }, 15000);

  it("does not check the model", () => {
    write(file, plan("approved"));
    allowed(delegate(project, tree, "executor", { model: "opus" }));
  });
});

describe("guard-delegation-plan lets every other call through", () => {
  const { project, tree } = ticket(TEMPLATE);

  it.each(["general-purpose", "Explore", "plugin:executor", "Executor", undefined])("agent type %j", (type) => {
    allowed(delegate(project, tree, type));
  });

  it("another tool", () => {
    allowed(fire(project, HOOK, "SendMessage", { to: "x", subagent_type: "executor" }, tree));
  });

  it("the default branch, a branch that is no ticket, and a repository outside the project", () => {
    allowed(delegate(project, project, "executor"));
    allowed(delegate(project, worktree(project, "spike/idea"), "executor"));
    const elsewhere = temporary("delegation-elsewhere-");
    git(elsewhere, "init", "-q", "-b", "feat/AB-1");
    allowed(delegate(project, elsewhere, "executor"));
    allowed(delegate(project, temporary("delegation-no-git-"), "executor"));
  });

  it("workflow off", () => {
    const off = ticket(TEMPLATE, "workflow:\n  enabled: false\n");
    allowed(delegate(off.project, off.tree, "executor"));
  });

  it("a rebase, which detaches HEAD", () => {
    const rebasing = ticket(null);
    git(rebasing.tree, "commit", "-q", "--allow-empty", "-m", "one");
    git(rebasing.tree, "checkout", "-q", "--detach");
    mkdirSync(join(git(rebasing.tree, "rev-parse", "--absolute-git-dir").trim(), "rebase-merge"));
    allowed(delegate(rebasing.project, rebasing.tree, "executor"));
  });
});

describe("guard-delegation-plan with a maestro.subagents list", () => {
  const entry = (name: string, role: string) => `    - role: ${role}\n      identity:\n        name:\n          value: ${name}\n`;
  const { project, tree, file } = ticket(
    null,
    `${ENABLED}maestro:\n  subagents:\n${entry("builder", "executor")}${entry("critic", "antagonist")}`,
  );

  it.each(["builder", "critic"])("refuses the listed %s", (type) => {
    refused(delegate(project, tree, type), file, /missing/);
  });

  it.each(["executor", "antagonist"])("lets the replaced %s through", (type) => {
    allowed(delegate(project, tree, type));
  });

  it("keeps the two defaults when the list is empty", () => {
    const empty = ticket(null, `${ENABLED}maestro:\n  subagents: []\n`);
    refused(delegate(empty.project, empty.tree, "executor"), empty.file, /missing/);
  });
});

describe("setup delivers guard-delegation-plan", () => {
  it("matches the Agent tool only, beside guard-fresh-session", () => {
    const settings = readSettings(configuredProject());
    for (const name of [HOOK, "guard-fresh-session"]) {
      const [entry] = entriesFor(settings, "PreToolUse", name);
      expect(new RegExp(`^(${entry!.matcher})$`).test("Agent")).toBe(true);
    }
    const [entry] = entriesFor(settings, "PreToolUse", HOOK);
    expect(["SendMessage", "Bash", "Edit"].some((t) => new RegExp(`^(${entry!.matcher})$`).test(t))).toBe(false);
  });
});
