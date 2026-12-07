import { describe, it, expect } from "vitest";
import { existsSync, mkdirSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parse, parseDocument } from "yaml";
import { runSetup } from "../src/setup/run";
import { detectEnvironment } from "../src/setup/env";
import { readRecordFile } from "../src/setup/write";
import { RECORD_PATH } from "../src/setup/record";
import { diagnoseMaestroProject } from "../src/doctor/maestro";
import { fileTree, fixedDecision, project } from "./aprovacao-fixtures";

const NAMES = ["maestro", "executor", "antagonist"] as const;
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
const config = (root: string) => parse(read(root, CONFIG)) as Record<string, any>;
const setConfig = (root: string, path: string[], value: unknown) => {
  const document = parseDocument(read(root, CONFIG));
  document.setIn(path, value);
  write(root, CONFIG, document.toString());
};

function definition(root: string, name: string): { front: Record<string, any>; body: string } {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(read(root, file(name)));
  if (!match) throw new Error(`no frontmatter in ${name}`);
  return { front: parse(match[1]!) as Record<string, any>, body: match[2]! };
}

const record = (root: string, name: string) => readRecordFile(root, RECORD_PATH)?.agents?.find((a) => a.name === name);
const agentWarnings = (root: string) => diagnoseMaestroProject(root).filter((f) => f.area === "agents");
const quarantine = (root: string, name: string) => {
  const dir = join(root, ".maestro/quarantine");
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.startsWith(`agent-${name}-`)) : [];
};

const MAESTRO_TOOLS = ["Agent(executor, antagonist)", "AskUserQuestion", "Read", "Edit", "Write", "Bash", "Grep", "Glob", "Skill"];
const EXECUTOR_TOOLS = ["Read", "Edit", "Write", "Bash", "Grep", "Glob"];
const ANTAGONIST_TOOLS = ["Read", "Grep", "Glob", "Bash"];

describe("the agents block of config.yaml", () => {
  it("writes every default explicitly in a new project", () => {
    const root = project();
    setup(root);

    const { agents } = config(root);
    expect(Object.keys(agents)).toEqual([...NAMES]);
    expect(agents.maestro).toMatchObject({ model: "inherit", tools: MAESTRO_TOOLS, enabled: true });
    expect(agents.executor).toMatchObject({ model: "sonnet", tools: EXECUTOR_TOOLS, enabled: true });
    expect(agents.antagonist).toMatchObject({ model: "sonnet", tools: ANTAGONIST_TOOLS, enabled: true });
    for (const name of NAMES) expect(agents[name].description).toBeTruthy();
  });

  it("does not also declare the maestro's model and tools in the maestro block", () => {
    const root = project();
    setup(root);

    const { maestro } = config(root);
    expect(maestro.cognition).not.toHaveProperty("model");
    expect(maestro.capability).not.toHaveProperty("tools");
  });

  it("is added to an older config without losing a value or a comment", () => {
    const root = project();
    const older = [
      "# my own note",
      "language:",
      "  default: pt_BR",
      "maestro:",
      "  cognition:",
      "    model: { value: opus, mode: required }",
      "  capability:",
      "    tools: { value: [Read], mode: required }",
      "agents:",
      "  executor:",
      "    model: haiku",
      "",
    ].join("\n");
    write(root, CONFIG, older);
    setup(root);

    const after = config(root);
    expect(read(root, CONFIG)).toContain("# my own note");
    expect(after.language.default).toBe("pt_BR");
    expect(after.maestro.cognition.model).toEqual({ value: "opus", mode: "required" });
    expect(after.maestro.capability.tools).toEqual({ value: ["Read"], mode: "required" });
    expect(after.agents.executor).toMatchObject({ model: "haiku", tools: EXECUTOR_TOOLS, enabled: true });
    expect(after.agents.maestro.model).toBe("inherit");
    expect(agentWarnings(root).map((f) => f.message).join("\n")).toMatch(/maestro\.cognition\.model.*agents\.maestro\.model/);
  });
});

describe("setup projects each enabled agent", () => {
  it("writes the three definitions with their frontmatter and a checksum each", () => {
    const root = project();
    setup(root);

    for (const name of NAMES) {
      const { front } = definition(root, name);
      expect(front.name).toBe(name);
      expect(front.description).toBe(config(root).agents[name].description);
      expect(front.model).toBe(config(root).agents[name].model);
      expect(front.tools).toBe(config(root).agents[name].tools.join(", "));
      expect(front).not.toHaveProperty("memory");
      expect(record(root, name)).toMatchObject({ path: file(name), checksum: expect.any(String) });
    }
    expect(definition(root, "maestro").front).not.toHaveProperty("omitClaudeMd");
    expect(definition(root, "executor").front.omitClaudeMd).toBe(true);
    expect(definition(root, "antagonist").front.omitClaudeMd).toBe(true);
    expect(definition(root, "maestro").body).toContain("# Operating instructions");
    expect(agentWarnings(root)).toEqual([]);
  });

  it("keeps the two subagent definitions unaware of each other", () => {
    const root = project();
    setup(root);

    expect(read(root, file("executor"))).not.toMatch(/antagonist/i);
    expect(read(root, file("antagonist"))).not.toMatch(/executor/i);
  });

  it("limits the executor to its briefing and the antagonist to a read-only verdict", () => {
    const root = project();
    setup(root);

    expect(definition(root, "executor").body).toMatch(/only inside the scope of your briefing/i);
    const { body } = definition(root, "antagonist");
    expect(body).toMatch(/adversar/i);
    expect(body).toMatch(/write nothing/i);
    expect(body).toMatch(/do(es)? not modify the repository/i);
    expect(body).toMatch(/`APPROVED` only (when|with) all (9|nine).*`PASS`/i);
    expect(body).toMatch(/to your caller/i);
    expect(body).toMatch(/evidence/i);
    expect(body.match(/^[1-9]\. /gm)).toHaveLength(9);
  });

  it("never writes an agent key to settings.json and says how to start", () => {
    const root = project();
    const first = setup(root);
    const second = setup(root);

    expect(JSON.parse(read(root, ".claude/settings.json"))).not.toHaveProperty("agent");
    expect(first.report).toContain("claude --agent maestro");
    expect(second.report).toContain("claude --agent maestro");
  });

  it("projects nothing for a disabled agent", () => {
    const root = project();
    write(root, CONFIG, "agents:\n  antagonist:\n    enabled: false\n");
    setup(root);

    expect(existsSync(join(root, file("antagonist")))).toBe(false);
    expect(record(root, "antagonist")).toBeUndefined();
    expect(existsSync(join(root, file("executor")))).toBe(true);
    expect(agentWarnings(root)).toEqual([]);
  });

  it("keeps the file of an agent disabled later, and doctor says it is still there", () => {
    const root = project();
    setup(root);
    const before = read(root, file("executor"));
    setConfig(root, ["agents", "executor", "enabled"], false);
    setup(root);

    expect(read(root, file("executor"))).toBe(before);
    expect(agentWarnings(root)).toHaveLength(1);
    expect(agentWarnings(root)[0]!.message).toContain(file("executor"));
  });

  it("does not project a declaration with an invalid field, and says so", () => {
    const root = project();
    write(root, CONFIG, "agents:\n  executor:\n    enabled: yes please\n");
    const result = setup(root);

    expect(existsSync(join(root, file("executor")))).toBe(false);
    expect(result.report).toMatch(/executor.*enabled/);
    expect(agentWarnings(root).map((f) => f.message).join("\n")).toMatch(/executor.*enabled/);
  });
});

describe("a config change and a hand edit", () => {
  it("doctor reports the difference without writing, and setup then updates the file", () => {
    const root = project();
    setup(root);
    setConfig(root, ["agents", "executor", "model"], "opus");
    const tree = fileTree(root);
    const before = read(root, file("executor"));

    expect(agentWarnings(root)).toEqual([{ level: "WARN", area: "agents", message: expect.stringContaining(file("executor")) }]);
    expect(fileTree(root)).toEqual(tree);
    expect(read(root, file("executor"))).toBe(before);

    setup(root);

    expect(definition(root, "executor").front.model).toBe("opus");
    expect(agentWarnings(root)).toEqual([]);
    expect(quarantine(root, "executor")).toEqual([]);
  });

  it("keeps a hand-edited file and quarantines the new projection once", () => {
    const root = project();
    setup(root);
    const recorded = record(root, "executor")!.checksum;
    write(root, file("executor"), "mine\n");
    setConfig(root, ["agents", "executor", "model"], "opus");
    const first = setup(root);
    setup(root);

    expect(read(root, file("executor"))).toBe("mine\n");
    expect(quarantine(root, "executor")).toHaveLength(1);
    expect(read(root, `.maestro/quarantine/${quarantine(root, "executor")[0]}`)).toContain("model: opus");
    expect(first.report).toContain(quarantine(root, "executor")[0]);
    expect(record(root, "executor")!.checksum).toBe(recorded);
    expect(agentWarnings(root)).toHaveLength(1);
    expect(agentWarnings(root)[0]!.level).toBe("WARN");
  });

  it("keeps a file it never wrote", () => {
    const root = project();
    write(root, file("maestro"), "---\nname: maestro\n---\nhand written\n");
    setup(root);

    expect(read(root, file("maestro"))).toContain("hand written");
    expect(record(root, "maestro")).toBeUndefined();
    expect(quarantine(root, "maestro")).toHaveLength(1);
    expect(agentWarnings(root)).toHaveLength(1);
  });

  it("never writes through a dangling symlink", () => {
    const root = project();
    mkdirSync(join(root, ".claude/agents"), { recursive: true });
    symlinkSync(join(root, "elsewhere.md"), join(root, file("executor")));
    setup(root);

    expect(existsSync(join(root, "elsewhere.md"))).toBe(false);
    expect(quarantine(root, "executor")).toHaveLength(1);
    expect(agentWarnings(root)).toHaveLength(1);
  });
});

describe("a repeated setup keeps every field of the install record (FIND-INT-025)", () => {
  const extra = {
    trace: "earlier-run",
    skills: [{ name: "s", source: "a/b", sourceType: "github", skillPath: "p", computedHash: "h", installedAt: "2026-01-01T00:00:00.000Z" }],
    somethingNewer: { kept: true },
  };

  const seed = (root: string, patch: Record<string, unknown>) =>
    write(root, RECORD_PATH, `${JSON.stringify({ ...readRecordFile(root, RECORD_PATH), ...patch }, null, 2)}\n`);

  it("on the already-configured path, even when it rewrites the record", () => {
    const root = project();
    setup(root);
    seed(root, { ...extra, templates: [], agents: [] });
    const result = setup(root);

    expect(result.report).toMatch(/already configured/);
    const after = readRecordFile(root, RECORD_PATH) as unknown as Record<string, any>;
    expect(after).toMatchObject(extra);
    expect(after.templates.length).toBeGreaterThan(0);
    expect(after.agents).toHaveLength(3);
  });

  it("on the path that installs again", () => {
    const root = project();
    setup(root);
    seed(root, { ...extra, version: "0.0.0" });
    const result = setup(root);

    expect(result.report).not.toMatch(/already configured/);
    const after = readRecordFile(root, RECORD_PATH) as unknown as Record<string, any>;
    expect(after.skills).toEqual(extra.skills);
    expect(after.somethingNewer).toEqual(extra.somethingNewer);
    expect(after.trace).not.toBe("earlier-run");
  });
});
