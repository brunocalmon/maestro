import { beforeAll, describe, expect, it } from "vitest";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { MCP_SHELL, MCP_SHELL_BATCH, TERMINAL, type RunResult } from "./helpers-shell-guards";
import { configuredProject, ENABLED, fire, repository, setWorkflow, temporary, worktree, write } from "./helpers-workflow-guards";

const HOOK = "guard-pr-draft";
const OPTIONAL = `${ENABLED}  antagonist:\n    mandatory: false\n`;
let main: string;
let tree: string;
let indexFile: string;
let audit: string;
let logbook: string;

beforeAll(() => {
  main = configuredProject();
  tree = worktree(main, "feat/ABC-1");
  indexFile = join(tree, "docs", "tickets", "ABC-1", "INDEX.md");
  audit = join(tree, "docs", "tickets", "ABC-1", "AUDIT.md");
  logbook = join(tree, "docs", "tickets", "ABC-1", "LOGBOOK.md");
  ticket("full", "DRAFT");
});

function ticket(mode: string, status: string): void {
  write(indexFile, `---\nticket: ABC-1\nmode: ${mode}\nstatus: ${status}\n---\n`);
}

const sh = (command: string, cwd = tree) => fire(main, HOOK, "Bash", { command }, cwd);
const ready = () => sh("gh pr ready");

function allowed(r: RunResult): void {
  expect(r.status, r.stderr).toBe(0);
  expect(r.stderr).toBe("");
  expect(r.stdout).toBe("");
}

function denied(r: RunResult, file: string, value: string | RegExp, action = "ready"): void {
  expect(r.status, r.stderr).toBe(2);
  expect(r.stderr).toContain(`guard-pr-draft: gh pr ${action} refused.`);
  expect(r.stderr).toMatch(/Rule: /);
  expect(r.stderr).toContain(`Found: ${file}: `);
  expect(r.stderr).toMatch(value);
  expect(r.stderr).toMatch(/Do: /);
}

const round = (n: number, verdict: string, delivery = "verification") =>
  `## Round ${n} — ${delivery}\n\n| # | Criterion |\n|---|---|\n| 1 | ok |\n\nVERDICT: ${verdict}\n`;
const skips = (what: string, reason: string) =>
  `## Skips and overrides\n\n| Date | Skip or override | Reason |\n|---|---|---|\n| 2026-01-01 | ${what} | ${reason} |\n`;
const checklist = (...items: string[]) => `# Logbook\n\n## Delivery checklist\n\n${items.join("\n")}\n`;

describe("gh pr create", () => {
  it.each([
    "gh pr create",
    "gh pr new --fill",
    "gh pr create --title -d --body x",
    "gh pr create -t --draft",
    "gh pr create --draft=false",
    "gh -R o/r pr create --fill",
    "git push && gh pr create --fill",
    'bash -c "gh pr create --fill"',
    'echo "$(gh pr create --fill)"',
    "GH_TOKEN=x env gh pr create",
  ])("is refused without draft: %s", (command) => {
    const r = sh(command);
    expect(r.status, r.stderr).toBe(2);
    expect(r.stderr).toContain("guard-pr-draft: gh pr create refused.");
    expect(r.stderr).toMatch(/Rule: .*draft\./);
    expect(r.stderr).toMatch(/Found: .*HEAD: branch feat\/ABC-1 of ticket ABC-1/);
    expect(r.stderr).toMatch(/Do: .*--draft/);
  });

  it.each([
    "gh pr create --draft --fill",
    "gh pr create -d",
    "gh pr create -df",
    "gh pr create --fill --draft=true",
    `gh pr create --title t --body "$(cat <<'EOF'\nit's a "quote\nEOF\n)" --draft`,
    "gh pr create --help",
  ])("is allowed as a draft or as help: %s", (command) => allowed(sh(command)));

  it.each([
    "gh pr view",
    "gh pr list",
    "gh issue create --title x",
    "gh pr ready --undo",
    "gh pr ready 12 --undo",
    'echo "gh pr create"',
    "git log --grep 'gh pr ready'",
    "# gh pr ready",
    "cat <<'EOF'\ngh pr ready\nEOF",
  ])("leaves other commands alone: %s", (command) => allowed(sh(command)));
});

describe("status and mode", () => {
  it.each(["DRAFT", "ANALYSIS", "APPROVED", "IMPLEMENTING", "BLOCKED", "<status>"])("%s keeps the draft", (status) => {
    ticket("full", `"${status}"`);
    write(audit, round(1, "APPROVED"));
    denied(ready(), indexFile, `status is ${status}`);
  });

  it("refuses a missing or unreadable INDEX.md, status or mode", () => {
    rmSync(indexFile);
    denied(ready(), indexFile, "missing or cannot be read");
    mkdirSync(indexFile);
    denied(ready(), indexFile, "missing or cannot be read");
    rmSync(indexFile, { recursive: true });
    write(indexFile, "---\nmode: full\n---\n");
    denied(ready(), indexFile, "has no status");
    write(indexFile, "---\nstatus: [\n---\n");
    denied(ready(), indexFile, "not valid YAML");
    write(indexFile, "---\nstatus: DONE\n---\n");
    denied(ready(), indexFile, "has no mode");
    ticket("hybrid", "DONE");
    denied(ready(), indexFile, "mode is hybrid");
  });
});

describe("mode full", () => {
  it.each(["VERIFYING", "DONE"])("%s with an approved last verification round leaves draft", (status) => {
    ticket("full", status);
    write(audit, `# Audit\n\n${round(1, "CHANGES_REQUIRED")}\n${round(2, "APPROVED")}\n<!-- note -->\n\n${skips("<...>", "<...>")}`);
    allowed(ready());
  });

  it.each([
    ["a later round asks for changes", round(1, "APPROVED") + round(2, "CHANGES_REQUIRED"), "CHANGES_REQUIRED"],
    ["only another delivery is approved", round(1, "APPROVED", "implementation"), "no \"## Round N"],
    ["the verdict is the template's", round(1, "<APPROVED | CHANGES_REQUIRED | ESCALATE_TO_HUMAN>"), "VERDICT: <APPROVED"],
    ["the round number is a placeholder", "## Round <N> — verification\n\nVERDICT: APPROVED\n", "no \"## Round N"],
    ["text follows the verdict", round(1, "APPROVED") + "\nbut not yet\n", "but not yet"],
    ["the round is only in a fence", "```\n" + round(1, "APPROVED") + "```\n", "no \"## Round N"],
    ["the round is only in a comment", "<!--\n" + round(1, "APPROVED") + "-->\n", "no \"## Round N"],
    ["a mandatory antagonist is skipped", skips("skip verification", "no time"), "no \"## Round N"],
  ])("keeps the draft when %s", (_, text, value) => {
    ticket("full", "VERIFYING");
    write(audit, text);
    denied(ready(), audit, value);
  });

  it("refuses a missing AUDIT.md", () => {
    ticket("full", "DONE");
    rmSync(audit, { force: true });
    denied(ready(), audit, "missing or cannot be read");
  });

  it("accepts a recorded skip or override only with an optional antagonist and a reason", () => {
    ticket("full", "DONE");
    setWorkflow(main, OPTIONAL);
    for (const what of ["skip verification", "override verification: CHANGES_REQUIRED"]) {
      write(audit, round(1, "CHANGES_REQUIRED") + skips(what, "the person decided"));
      allowed(ready());
    }
    for (const [what, reason] of [["skip verification", ""], ["skip verification", "<...>"], ["skip analysis", "x"], ["we skip verification", "x"]]) {
      write(audit, skips(what!, reason!));
      denied(ready(), audit, "no \"## Round N");
    }
    setWorkflow(main, ENABLED);
  });
});

describe("mode local", () => {
  beforeAll(() => rmSync(audit, { force: true }));

  it("leaves draft with a fully evidenced checklist, without AUDIT.md", () => {
    ticket("local", "VERIFYING");
    write(logbook, checklist("- [ ] old — ") + "\n## Delivery checklist\n\n- [x] builds — `npm run build` exit 0\n  - detail\n- [X] tested — 3 tests\n\n## Notes\n\n- free\n");
    allowed(ready());
  });

  it.each([
    ["no section", "# Logbook\n- [x] a — b\n", "no \"## Delivery checklist\" section"],
    ["no item", checklist("nothing yet"), "has no item"],
    ["an open item", checklist("- [x] a — b", "- [ ] c — d"), "- [ ] c — d"],
    ["no evidence", checklist("- [x] a"), "- [x] a"],
    ["empty evidence", checklist("- [x] a — "), "- [x] a"],
    ["a placeholder criterion", checklist("- [x] <criterion> — done"), "<criterion>"],
    ["placeholder evidence", checklist("- [x] a — <evidence>"), "<evidence>"],
    ["an item without a box", checklist("- [x] a — b", "- c"), "\"- c\""],
    ["a later section that is open", checklist("- [x] a — b") + checklist("- [ ] a — b"), "- [ ] a — b"],
  ])("keeps the draft with %s", (_, text, value) => {
    ticket("local", "DONE");
    write(logbook, text);
    expect(ready().stderr).toContain(value);
    denied(ready(), logbook, /Found/);
  });

  it("refuses a missing LOGBOOK.md", () => {
    ticket("local", "DONE");
    rmSync(logbook);
    denied(ready(), logbook, "missing or cannot be read");
  });
});

describe("where it acts", () => {
  beforeAll(() => ticket("full", "DRAFT"));

  it("judges the repository the command runs in", () => {
    denied(sh(`cd ${tree} && gh pr ready`, main), indexFile, "status is DRAFT");
    denied(sh(`cd "$CLAUDE_PROJECT_DIR" && cd ${tree}; gh pr ready 7`, main), indexFile, "status is DRAFT");
    allowed(sh(`cd ${main} && gh pr ready`));
    allowed(sh(`cd ${main} && gh pr create`));
  });

  it("reads command, code and commands[] from every shell tool", () => {
    const inputs: [string, Record<string, unknown>][] = [
      [TERMINAL, { command: "gh pr ready" }],
      [MCP_SHELL, { language: "shell", code: "gh pr ready" }],
      [MCP_SHELL_BATCH, { commands: ["ls", "gh pr ready"] }],
      [MCP_SHELL_BATCH, { commands: [{ label: "a", command: "gh pr ready" }] }],
    ];
    for (const [tool, input] of inputs) denied(fire(main, HOOK, tool, input, tree), indexFile, "status is DRAFT");
    allowed(fire(main, HOOK, MCP_SHELL, { language: "python", code: "gh pr ready" }, tree));
  });

  it("allows without a ticket folder, off a ticket branch and outside git", () => {
    allowed(sh("gh pr ready", worktree(main, "feat/ABC-2")));
    allowed(sh("gh pr create", worktree(main, "chore/x")));
    allowed(sh("gh pr ready", main));
    allowed(sh("gh pr ready", temporary("pr-draft-")));
  });

  it("leaves another repository alone", () => {
    allowed(sh(`cd ${repository()} && gh pr create`));
  });

  it("allows when the workflow is off or the config is absent or unreadable", () => {
    const config = join(main, ".maestro", "config.yaml");
    for (const yaml of ["", "workflow:\n  enabled: false\n"]) {
      setWorkflow(main, yaml);
      allowed(ready());
    }
    for (const unreadable of ["workflow: [\n", null]) {
      if (unreadable === null) rmSync(config);
      else write(config, unreadable);
      allowed(ready());
      allowed(sh("gh pr create"));
    }
  });
});
