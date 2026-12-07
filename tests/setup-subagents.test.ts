import { describe, it, expect } from "vitest";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parse, parseDocument } from "yaml";
import { runSetup } from "../src/setup/run";
import { detectEnvironment } from "../src/setup/env";
import { readRecordFile } from "../src/setup/write";
import { RECORD_PATH } from "../src/setup/record";
import { diagnoseMaestroProject } from "../src/doctor/maestro";
import { diagnoseAgents, formatAgentProblems } from "../src/agents/diagnose";
import { fileTree, fixedDecision, project } from "./aprovacao-fixtures";

const CONFIG = ".maestro/config.yaml";
const file = (name: string) => `.claude/agents/${name}.md`;

function setup(root: string) {
  return runSetup({
    env: detectEnvironment(root),
    root,
    write: true,
    target: "claude-code",
    previous: readRecordFile(root, RECORD_PATH),
    approval: { source: fixedDecision(true) },
  });
}

const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");
const write = (root: string, path: string, content: string) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
};
const setConfig = (root: string, path: string[], value: unknown) => {
  const document = parseDocument(read(root, CONFIG));
  document.setIn(path, value);
  write(root, CONFIG, document.toString());
};
const declare = (root: string, list: unknown) => setConfig(root, ["maestro", "subagents"], list);

const set = (value: unknown) => ({ value, mode: "suggested" });
const entry = (name: string, role: string, more: Record<string, unknown> = {}) => ({
  role,
  identity: { name: set(name) },
  ...more,
});
const VALID = [entry("backend-dev", "executor"), entry("ui-dev", "executor"), entry("reviewer", "antagonist")];

function definition(root: string, name: string): { front: Record<string, any>; body: string } {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(read(root, file(name)));
  if (!match) throw new Error(`no frontmatter in ${name}`);
  return { front: parse(match[1]!) as Record<string, any>, body: match[2]! };
}
const agentFiles = (root: string) => readdirSync(join(root, ".claude/agents")).sort();
const warnings = (root: string) => diagnoseMaestroProject(root).filter((f) => f.area === "agents").map((f) => f.message);

/** A project that has the seeded files and a list, with no agent file yet. */
function listed(list: unknown): string {
  const root = project();
  write(root, CONFIG, "agents:\n  executor: { enabled: false }\n  antagonist: { model: 3 }\n");
  setup(root);
  declare(root, list);
  return root;
}

describe("an empty subagent list", () => {
  it("projects executor and antagonist from agents.*", () => {
    const root = project();
    setup(root);

    expect(agentFiles(root)).toEqual(["antagonist.md", "executor.md", "maestro.md"]);
    expect(definition(root, "maestro").front.tools).toContain("Agent(executor, antagonist)");
    expect(definition(root, "maestro").body).not.toContain("## Subagents");
  });
});

describe("a valid subagent list replaces executor and antagonist", () => {
  it("projects only the listed entries, with the role's factory defaults", () => {
    const root = project();
    write(root, CONFIG, `maestro:\n  subagents: ${JSON.stringify(VALID)}\nagents:\n  executor: { model: haiku }\n`);
    const result = setup(root);

    expect(agentFiles(root)).toEqual(["backend-dev.md", "maestro.md", "reviewer.md", "ui-dev.md"]);
    const dev = definition(root, "backend-dev");
    expect(dev.front).toEqual({
      name: "backend-dev",
      description: "Implements the task of a briefing, only within the declared scope",
      tools: "Read, Edit, Write, Bash, Grep, Glob",
      model: "sonnet",
      omitClaudeMd: true,
    });
    expect(dev.body.trim()).toBe(read(root, ".maestro/subagents/executor/behavior.md").trim());
    const reviewer = definition(root, "reviewer");
    expect(reviewer.front.tools).toBe("Read, Grep, Glob, Bash");
    expect(reviewer.front.omitClaudeMd).toBe(true);
    expect(reviewer.body.trim()).toBe(read(root, ".maestro/subagents/antagonist/behavior.md").trim());
    expect(result.report).toContain("claude --agent maestro");
    expect(warnings(root)).toEqual([]);
    expect(diagnoseAgents(root)).toEqual([]);
  });

  it("narrows the maestro's Agent tool and ends its definition with the list by role", () => {
    const root = listed(VALID);
    write(root, "extra.md", "my extra rule\n");
    setConfig(root, ["maestro", "instruction", "additional_behavior", "value"], "extra.md");
    setup(root);

    const { front, body } = definition(root, "maestro");
    expect(front.tools).toBe("Agent(backend-dev, ui-dev, reviewer), AskUserQuestion, Read, Edit, Write, Bash, Grep, Glob, Skill");
    expect(front).not.toHaveProperty("omitClaudeMd");
    const section = body.slice(body.indexOf("## Subagents"));
    expect(body.indexOf("## Subagents")).toBeGreaterThan(body.indexOf("my extra rule"));
    expect(section).toMatch(/replace.*`executor`.*`antagonist`/);
    expect(section).toMatch(/executor.*`backend-dev`, `ui-dev`/);
    expect(section).toMatch(/antagonist.*`reviewer`/);
  });

  it("tells the maestro there is no antagonist when an optional one is not listed", () => {
    const root = listed([entry("backend-dev", "executor")]);
    setConfig(root, ["workflow", "antagonist", "mandatory"], false);
    setup(root);

    const { body } = definition(root, "maestro");
    const section = body.slice(body.indexOf("## Subagents"));
    expect(section).toMatch(/executor role: `backend-dev`/);
    expect(section).not.toContain("antagonist role");
    expect(section).not.toMatch(/where these instructions name one of those, delegate/);
    expect(section).toMatch(/no antagonist.*delegate none/i);
    expect(section).toMatch(/human's approval.*closes the gate/);
    expect(section).toMatch(/skip.*reason.*"Skips and overrides".*`AUDIT\.md`/);
  });

  it("uses the entry's own model, tools and files", () => {
    const root = listed([
      entry("dev", "executor", {
        identity: { name: set("dev"), description: set("notes/who.md") },
        cognition: { model: set("opus") },
        capability: { tools: set(["Read"]) },
        instruction: { behavior: set("notes/how.md"), additional_behavior: set("notes/more.md") },
      }),
      entry("judge", "antagonist", {
        identity: { name: set("judge"), description: set("") },
        instruction: { behavior: set(""), additional_behavior: set("notes/more.md") },
      }),
    ]);
    write(root, "notes/who.md", "Writes the backend\n");
    write(root, "notes/how.md", "Do it this way\n");
    write(root, "notes/more.md", "And also this\n");
    setup(root);

    const dev = definition(root, "dev");
    expect(dev.front).toMatchObject({ description: "Writes the backend", model: "opus", tools: "Read" });
    expect(dev.body.trim()).toBe("Do it this way\n\nAnd also this");
    const judge = definition(root, "judge");
    expect(judge.front.description).toMatch(/^Validates/);
    expect(judge.body.trim()).toBe(`${read(root, ".maestro/subagents/antagonist/behavior.md").trim()}\n\nAnd also this`);
  });
});

describe("a refused subagent list", () => {
  const exec = entry("dev", "executor");
  const anta = entry("judge", "antagonist");
  const cases: [string, unknown, RegExp][] = [
    ["is not a list", "dev", /not a list/],
    ["has no executor", [anta], /no executor/],
    ["has no antagonist", [exec], /no antagonist/],
    ["has a scalar entry", [exec, anta, "x"], /subagents\[2\]/],
    ["has an unknown role", [exec, anta, entry("x", "reviewer")], /x: role/],
    ["has a role in value/mode form", [exec, anta, { ...entry("x", "executor"), role: set("executor") }], /x: role/],
    ["has no name", [exec, anta, { role: "executor" }], /subagents\[2\]: identity\.name/],
    ["repeats a name", [exec, anta, entry("dev", "executor")], /dev: identity\.name.*repeated/],
    ["names an entry maestro", [exec, anta, entry("maestro", "executor")], /maestro: identity\.name/],
    ["has a name outside the pattern", [exec, anta, entry("../Dev", "executor")], /identity\.name/],
    ["has a property outside value/mode", [exec, anta, entry("x", "executor", { cognition: { model: "opus" } })], /x: cognition\.model/],
    ["has a model that is not a text", [exec, anta, entry("x", "executor", { cognition: { model: set(3) } })], /x: cognition\.model/],
    ["has tools that are not a list", [exec, anta, entry("x", "executor", { capability: { tools: set("Read") } })], /x: capability\.tools/],
    ["points at a missing behavior", [exec, anta, entry("x", "executor", { instruction: { behavior: set("no.md") } })], /x: instruction\.behavior.*no\.md/],
    ["points at a missing description", [exec, anta, entry("x", "executor", { identity: { name: set("x"), description: set("no.md") } })], /x: identity\.description.*no\.md/],
    ...["Edit", "Write", "MultiEdit", "NotebookEdit", "Agent", "Task", "Agent(dev)", "Read, Write", "*", "Read, *"].map(
      (tool): [string, unknown, RegExp] => [
        `gives an antagonist ${tool}`,
        [exec, entry("judge", "antagonist", { capability: { tools: set(["Read", tool]) } })],
        /judge: capability\.tools/,
      ],
    ),
  ];

  it.each(cases)("%s: setup completes and says why, writing nothing", (_, list, reason) => {
    const root = listed(list);
    const before = agentFiles(root);
    const maestro = read(root, file("maestro"));
    const result = setup(root);

    expect(result.exitCode).toBe(0);
    expect(result.report).toMatch(reason);
    expect(agentFiles(root)).toEqual(before);
    expect(read(root, file("maestro"))).toBe(maestro);
    expect(existsSync(join(root, ".maestro/quarantine"))).toBe(false);

    const lines = formatAgentProblems(diagnoseAgents(root));
    expect(lines.join("\n")).toMatch(reason);
    for (const line of lines) expect(result.report).toContain(line.replace("agent profile: ", ""));
  });

  it("writes no agent file in a new project and reports every reason", () => {
    const root = project();
    write(root, CONFIG, `maestro:\n  subagents: ${JSON.stringify([entry("maestro", "executor"), entry("Bad", "executor")])}\n`);
    const result = setup(root);

    expect(existsSync(join(root, ".claude/agents"))).toBe(false);
    expect(result.report).toMatch(/maestro: identity\.name/);
    expect(result.report).toMatch(/Bad: identity\.name/);
    expect(result.report).toMatch(/no antagonist/);
    expect(result.report).not.toContain("claude --agent maestro");
    const tree = fileTree(root);
    diagnoseMaestroProject(root);
    diagnoseAgents(root);
    expect(fileTree(root)).toEqual(tree);
  });
});

describe("files and records across list changes", () => {
  it("keeps the file of a name no longer declared, and doctor warns about it", () => {
    const root = project();
    setup(root);
    const old = read(root, file("executor"));
    declare(root, VALID);
    setup(root);

    expect(read(root, file("executor"))).toBe(old);
    expect(warnings(root)).toHaveLength(2);
    expect(warnings(root).join("\n")).toContain(file("executor"));

    declare(root, []);
    setup(root);

    expect(existsSync(join(root, file("ui-dev")))).toBe(true);
    expect(warnings(root)).toHaveLength(3);
    expect(warnings(root).join("\n")).toContain(file("ui-dev"));
    expect(definition(root, "maestro").front.tools).toContain("Agent(executor, antagonist)");
  });

  it("keeps a hand-edited file of a listed subagent and quarantines the projection", () => {
    const root = listed(VALID);
    write(root, file("ui-dev"), "mine\n");
    setup(root);

    expect(read(root, file("ui-dev"))).toBe("mine\n");
    expect(readdirSync(join(root, ".maestro/quarantine")).filter((f) => f.startsWith("agent-ui-dev-"))).toHaveLength(1);
  });
});
