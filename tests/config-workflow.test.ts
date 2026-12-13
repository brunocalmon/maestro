import { describe, it, expect } from "vitest";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse, parseDocument } from "yaml";
import { diagnoseAgents } from "../src/agents/diagnose";
import { defaultWorkflowSettings } from "../src/config/schema";
import { readWorkflow } from "../src/config/workflow";
import { diagnoseMaestroProject } from "../src/doctor/maestro";
import { detectEnvironment } from "../src/setup/env";
import { RECORD_PATH } from "../src/setup/record";
import { runSetup } from "../src/setup/run";
import { readRecordFile } from "../src/setup/write";
import { fileTree, fixedDecision, project } from "./aprovacao-fixtures";

const CONFIG = ".maestro/config.yaml";
/** The default forbidden pattern, in two parts so that the test lint of this repository does not match the test of its own default. */
const DEFAULT_PATTERN = `(?<![\\w-])${["id", "test"].join("-")}(?![\\w-])`;

const DEFAULTS = {
  enabled: false,
  mode: "local",
  ticket: { pattern: "^[A-Z][A-Z0-9]*(-[A-Z0-9]+)*-[0-9]+$", branch_prefix: "feat/", split_prs: false },
  docs: { root: "docs", adr: "docs/adr" },
  antagonist: { mandatory: true },
  test_lint: { forbidden_patterns: [DEFAULT_PATTERN], paths: ["tests/**", "test/**", "**/*.test.*", "**/*.spec.*"] },
};

const setup = (root: string) =>
  runSetup({
    env: detectEnvironment(root),
    root,
    write: true,
    target: "claude-code",
    previous: readRecordFile(root, RECORD_PATH),
    approval: { source: fixedDecision(true) },
  });

const read = (root: string, path = CONFIG) => readFileSync(join(root, path), "utf8");
const write = (root: string, content: string) => {
  mkdirSync(join(root, ".maestro"), { recursive: true });
  writeFileSync(join(root, CONFIG), content);
};
const setConfig = (root: string, path: string, value: unknown) => {
  const document = parseDocument(read(root));
  document.setIn(path.split("."), value);
  write(root, document.toString());
};
const configMessages = (root: string) => diagnoseMaestroProject(root).filter((f) => f.area === "config").map((f) => f.message);
const entry = (name: string, role: string) => ({ role, identity: { name: { value: name, mode: "suggested" } } });

describe("the workflow block", () => {
  it("is written in a new project with its defaults and a section comment", () => {
    const root = project();
    setup(root);

    expect((parse(read(root)) as Record<string, any>).workflow).toEqual(DEFAULTS);
    expect(defaultWorkflowSettings()).toEqual(DEFAULTS);
    expect(read(root)).toMatch(/\n# .+\nworkflow:\n/);
    expect(configMessages(root)).toEqual([]);
  });

  it("gets its missing keys in an existing file, keeping values and comments", () => {
    const root = project();
    write(root, "# mine\nworkflow:\n  mode: full # keep\n  ticket:\n    branch_prefix: fix/\n");
    setup(root);

    expect(read(root)).toContain("# mine\n");
    expect(read(root)).toContain("mode: full # keep\n");
    expect((parse(read(root)) as Record<string, any>).workflow).toEqual({
      ...DEFAULTS,
      mode: "full",
      ticket: { ...DEFAULTS.ticket, branch_prefix: "fix/" },
    });
  });

  it("is read with the default for every absent key", () => {
    const root = project();
    expect(readWorkflow(root)).toEqual({ settings: DEFAULTS, problems: [] });

    write(root, "workflow:\n  enabled: true\n  docs: { adr: decisions }\n");

    expect(readWorkflow(root)).toEqual({
      settings: { ...DEFAULTS, enabled: true, docs: { root: "docs", adr: "decisions" } },
      problems: [],
    });
  });

  it.each([
    ["enabled", "yes"],
    ["mode", "remote"],
    ["mode", null],
    ["ticket.pattern", "("],
    ["ticket.pattern", 3],
    ["ticket.branch_prefix", false],
    ["ticket.pattern", ""],
    ["ticket.pattern", "   "],
    ["ticket.pattern", ".*"],
    ["ticket.pattern", ".+"],
    ["ticket.pattern", "^"],
    ["ticket.pattern", "(ABC)?"],
    ["ticket.branch_prefix", "a//.b.lock/"],
    ["ticket.branch_prefix", "a//"],
    ["ticket.branch_prefix", ".hidden/"],
    ["ticket.branch_prefix", "a/."],
    ["ticket.branch_prefix", "a.lock/"],
    ["docs.root", ".git/hooks"],
    ["docs.root", ".git"],
    ["docs.adr", ".git/hooks"],
    ["docs.adr", "docs/../.git"],
    ["docs.adr", "./.GIT/info"],
    ["ticket.split_prs", 1],
    ["docs.root", ""],
    ["docs.adr", ["docs"]],
    ["antagonist.mandatory", "false"],
    ["test_lint.forbidden_patterns", ["ok", "("]],
    ["test_lint.forbidden_patterns", DEFAULT_PATTERN],
    ["test_lint.paths", ["tests/**", 3]],
    ["test_lint.paths", {}],
  ])("reports an invalid %s (%j) by its key path, uses the default and leaves the file", (key, value) => {
    const root = project();
    setup(root);
    setConfig(root, `workflow.${key}`, value);
    const before = read(root);

    const { settings, problems } = readWorkflow(root);
    expect(settings).toEqual(DEFAULTS);
    expect(problems.map((p) => p.path)).toEqual([`workflow.${key}`]);

    const line = expect.stringContaining(`${CONFIG}: workflow.${key} `);
    const tree = fileTree(root);
    expect(configMessages(root)).toEqual([line]);
    expect(fileTree(root)).toEqual(tree);

    const result = setup(root);
    expect(result.exitCode).toBe(0);
    expect(result.report).toContain(configMessages(root)[0]);
    expect(read(root)).toBe(before);
  });

  it.each([
    ["ticket.pattern", "^JIRA-\\d+$"],
    ["ticket.pattern", "[A-Z]+-[0-9]+"],
    ["ticket.branch_prefix", ""],
    ["ticket.branch_prefix", "feature/team.a/"],
    ["ticket.branch_prefix", "release-1."],
    ["ticket.branch_prefix", "x.lock"],
    ["docs.root", "."],
    ["docs.root", ".github/docs"],
    ["docs.adr", "docs/.gitkept/adr"],
  ])("accepts %s (%j)", (key, value) => {
    const root = project();
    setup(root);
    setConfig(root, `workflow.${key}`, value);

    expect(readWorkflow(root).problems).toEqual([]);
  });

  it.each(["workflow", "agents"])("doctor warns when an existing config file lacks %s", (block) => {
    const root = project();
    setup(root);
    const document = parseDocument(read(root));
    document.delete(block);
    write(root, document.toString());
    const before = read(root);

    const findings = diagnoseMaestroProject(root).filter((f) => f.area === "config");

    expect(findings).toEqual([{ level: "WARN", area: "config", message: expect.stringContaining(`${block} block`) }]);
    expect(read(root)).toBe(before);
  });
});

describe("workflow.antagonist.mandatory", () => {
  const listed = (mandatory: unknown, list: unknown): string => {
    const root = project();
    setup(root);
    setConfig(root, "workflow.antagonist.mandatory", mandatory);
    setConfig(root, "maestro.subagents", list);
    return root;
  };

  it("false accepts a list with no antagonist and leaves no empty line for the role", () => {
    const root = listed(false, [entry("dev", "executor")]);
    const result = setup(root);

    expect(result.report).not.toContain("refused");
    expect(diagnoseAgents(root)).toEqual([]);
    const section = read(root, ".claude/agents/maestro.md").split("## Subagents")[1]!;
    expect(section).toContain("- executor role: `dev`");
    expect(section).not.toContain("antagonist role");
  });

  it.each([true, "no"])("%j refuses a list with no antagonist", (mandatory) => {
    const root = listed(mandatory, [entry("dev", "executor")]);

    expect(setup(root).report).toMatch(/refused.*no antagonist/);
    expect(diagnoseAgents(root).map((p) => p.reason)).toEqual(["has no antagonist"]);
  });

  it("false still requires an executor", () => {
    const root = listed(false, [entry("judge", "antagonist")]);

    expect(setup(root).report).toMatch(/refused.*no executor/);
  });

  const CONTRADICTION = /workflow\.antagonist\.mandatory is true.*agents\.antagonist\.enabled is false/;

  it("true with an empty list and a disabled antagonist is reported by setup and doctor", () => {
    const root = project();
    setup(root);
    setConfig(root, "agents.antagonist.enabled", false);
    const before = read(root);
    const agent = read(root, ".claude/agents/antagonist.md");

    expect(configMessages(root)).toEqual([expect.stringMatching(CONTRADICTION)]);
    const result = setup(root);

    expect(result.exitCode).toBe(0);
    expect(result.report).toMatch(CONTRADICTION);
    expect(read(root)).toBe(before);
    expect(read(root, ".claude/agents/antagonist.md")).toBe(agent);
  });

  it.each([
    [false, []],
    [true, [entry("dev", "executor"), entry("judge", "antagonist")]],
  ])("mandatory %j with list %j and a disabled antagonist is no contradiction", (mandatory, list) => {
    const root = listed(mandatory, list);
    setConfig(root, "agents.antagonist.enabled", false);

    expect(configMessages(root)).toEqual([]);
    expect(setup(root).report).not.toMatch(CONTRADICTION);
  });
});
