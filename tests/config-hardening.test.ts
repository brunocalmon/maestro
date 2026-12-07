import { describe, it, expect } from "vitest";
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { parseDocument } from "yaml";
import { diagnoseAgents, formatAgentProblems } from "../src/agents/diagnose";
import { readWorkflow } from "../src/config/workflow";
import { diagnoseMaestroProject } from "../src/doctor/maestro";
import { detectEnvironment } from "../src/setup/env";
import { RECORD_PATH } from "../src/setup/record";
import { runSetup } from "../src/setup/run";
import { readRecordFile } from "../src/setup/write";
import { fileTree, fixedDecision, project } from "./aprovacao-fixtures";

const CONFIG = ".maestro/config.yaml";

const setup = (root: string) =>
  runSetup({
    env: detectEnvironment(root),
    root,
    write: true,
    target: "claude-code",
    previous: readRecordFile(root, RECORD_PATH),
    approval: { source: fixedDecision(true) },
  });

const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");
const write = (root: string, path: string, content: string) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
};
const setConfig = (root: string, path: string, value: unknown) => {
  const document = parseDocument(read(root, CONFIG));
  document.setIn(path.split("."), value);
  write(root, CONFIG, document.toString());
};
const set = (value: unknown) => ({ value, mode: "suggested" });
const entry = (name: string, role: string, more: Record<string, unknown> = {}) => ({ role, identity: { name: set(name) }, ...more });
const REVIEWER = entry("reviewer", "antagonist");

const agentFiles = (root: string) => (existsSync(join(root, ".claude/agents")) ? readdirSync(join(root, ".claude/agents")).sort() : []);
const messages = (root: string, area: string) => diagnoseMaestroProject(root).filter((f) => f.area === area).map((f) => f.message);
const profiles = (root: string) => formatAgentProblems(diagnoseAgents(root)).join("\n");

/** A set-up project with every agent enabled and no agent file yet. */
function seeded(): string {
  const root = project();
  write(root, CONFIG, "agents:\n  maestro: { enabled: false }\n  executor: { enabled: false }\n  antagonist: { enabled: false }\n");
  setup(root);
  for (const name of ["maestro", "executor", "antagonist"]) setConfig(root, `agents.${name}.enabled`, true);
  return root;
}

/** A seeded project with this `maestro.subagents` list. */
function listed(list: unknown): string {
  const root = seeded();
  setConfig(root, "maestro.subagents", list);
  return root;
}

describe("agents.antagonist.tools", () => {
  it.each([["Edit"], ["Write"], ["MultiEdit"], ["NotebookEdit"], ["Agent(executor)"], ["Task"], ["*"], ["Read, Edit"]])(
    "does not project an antagonist that lists %s",
    (tool) => {
      const root = seeded();
      setConfig(root, "agents.antagonist.tools", ["Read", tool]);
      const result = setup(root);

      expect(agentFiles(root)).toEqual(["executor.md", "maestro.md"]);
      expect(result.report).toContain("agent antagonist not projected: agents.antagonist.tools: an antagonist cannot use");
      expect(messages(root, "agents").join("\n")).toContain("agent antagonist cannot be projected: agents.antagonist.tools");
    },
  );
});

describe("a config file that cannot be read", () => {
  const BROKEN = [
    ["a syntax error", "language:\n  default: [en_US\n", /Flow sequence|flow collection/i],
    ["a duplicate key", "language: {}\nlanguage: {}\n", /Map keys must be unique/],
    ["a scalar as the whole file", "just text\n", /is a single value, not a block of keys/],
    ["a list as the whole file", "- a\n- b\n", /is a list, not a block of keys/],
    ["an alias to a missing anchor", "language: *nowhere\n", /Unresolved alias.*nowhere/],
    ["a set as the whole file", "!!set {a, b}\n", /is a !!set, not a block of keys/],
    ["a set as a block", "workflow: !!set {a, b}\n", /workflow is a !!set, not a block of keys/],
    ["an ordered map as a block", "workflow: !!omap [a: 1]\n", /workflow is a !!omap, not a block of keys/],
    ["a set as the agents block", "agents: !!set {maestro}\n", /agents is a !!set, not a block of keys/],
    ["a set as a nested block", "git:\n  groups: !!set {a}\n", /git\.groups is a !!set, not a block of keys/],
  ] as const;

  it.each(BROKEN)("with %s is reported by setup and doctor and left alone", (_, content, reason) => {
    const root = project();
    write(root, CONFIG, content);

    const result = setup(root);

    expect(result.exitCode).toBe(0);
    expect(result.report).toContain(`${CONFIG}: not read: `);
    expect(result.report).toMatch(reason);
    expect(read(root, CONFIG)).toBe(content);
    expect(agentFiles(root)).toEqual([]);
    expect(existsSync(join(root, ".maestro/subagents/maestro/behavior.md"))).toBe(true);

    const second = setup(root);
    expect(second.report).toMatch(reason);

    const before = fileTree(root);
    const config = messages(root, "config");
    expect(config).toHaveLength(1);
    expect(config[0]).toContain(`${CONFIG}: not read: `);
    expect(config[0]).toMatch(reason);
    expect(messages(root, "agents")).toEqual([]);
    expect(profiles(root)).toContain(CONFIG);
    expect(profiles(root)).toMatch(reason);
    expect(fileTree(root)).toEqual(before);
    expect(read(root, CONFIG)).toBe(content);
  });
});

describe("an ordered map that is not a block", () => {
  it.each(["mine: !!omap [a: 1]\n", "language:\n  exceptions: !!omap [a: 1]\n"])("does not spread to the keys setup adds: %j", (content) => {
    const root = project();
    write(root, CONFIG, content);

    expect(setup(root).exitCode).toBe(0);

    expect(read(root, CONFIG).match(/!!omap/g)).toHaveLength(1);
    expect(parseDocument(read(root, CONFIG)).errors).toEqual([]);
    expect(agentFiles(root)).toEqual(["antagonist.md", "executor.md", "maestro.md"]);
    expect(messages(root, "config")).toEqual([]);
  });
});

describe("a config path that cannot be opened", () => {
  /** Setup and doctor report the reason, setup does its other steps, doctor writes nothing. */
  function expectReported(root: string, reason: string): void {
    const line = `${CONFIG}: not read: ${reason}`;
    const result = setup(root);

    expect(result.exitCode).toBe(0);
    expect(result.report).toContain(line);
    expect(setup(root).report).toContain(line);
    expect(agentFiles(root)).toEqual([]);
    expect(existsSync(join(root, ".maestro/subagents/maestro/behavior.md"))).toBe(true);

    expect(messages(root, "config")).toEqual([line]);
    expect(messages(root, "agents")).toEqual([]);
    expect(profiles(root)).toContain(`not read: ${reason}`);
  }

  it("is a directory", () => {
    const root = project();
    mkdirSync(join(root, CONFIG), { recursive: true });

    expectReported(root, "is a directory, not a file");
    expect(readdirSync(join(root, CONFIG))).toEqual([]);
  });

  // The superuser reads a file whatever its mode.
  it.skipIf(process.getuid?.() === 0)("is a file with no read permission", () => {
    const root = project();
    write(root, CONFIG, "language: {}\n");
    chmodSync(join(root, CONFIG), 0o000);

    expectReported(root, "permission denied");
    chmodSync(join(root, CONFIG), 0o600);
    expect(read(root, CONFIG)).toBe("language: {}\n");
  });

  it("is a dangling symlink, whose target is not created", () => {
    const root = project();
    const target = join(mkdtempSync(join(tmpdir(), "crs-out-")), "config.yaml");
    mkdirSync(join(root, ".maestro"), { recursive: true });
    symlinkSync(target, join(root, CONFIG));

    expectReported(root, "is a symbolic link to a file that does not exist");
    expect(existsSync(target)).toBe(false);
    expect(lstatSync(join(root, CONFIG)).isSymbolicLink()).toBe(true);
  });

  it("is not a symlink to an existing file, which is completed through the link", () => {
    const root = project();
    const target = join(mkdtempSync(join(tmpdir(), "crs-out-")), "config.yaml");
    writeFileSync(target, "language:\n  default: pt_BR\n");
    mkdirSync(join(root, ".maestro"), { recursive: true });
    symlinkSync(target, join(root, CONFIG));

    expect(setup(root).report).not.toContain("not read");
    expect(readFileSync(target, "utf8")).toContain("default: pt_BR");
    expect(readFileSync(target, "utf8")).toContain("workflow:");
    expect(lstatSync(join(root, CONFIG)).isSymbolicLink()).toBe(true);
  });
});

describe("a config file with no content", () => {
  const EMPTY: [string, string, string[]][] = [
    ["nothing", "", []],
    ["blank lines", "\n\n", []],
    ["only comments", "# mine\n# also mine\n\n# and this\n", ["# mine", "# also mine", "# and this"]],
    ["a null word", "# above\nnull # beside\n# below\n", ["# above", "# beside", "# below"]],
    ["a null tilde", "~\n", []],
    ["a bare document marker", "--- # marked\n", ["# marked"]],
  ];

  it.each(EMPTY)("holding %s is reported by doctor as missing blocks and left alone", (_, content) => {
    const root = project();
    write(root, CONFIG, content);
    const before = fileTree(root);

    const findings = diagnoseMaestroProject(root).map((f) => f.message).join("\n");

    for (const block of ["language", "maestro", "agents", "workflow"]) expect(findings).toContain(block);
    expect(findings).not.toContain("not read");
    expect(profiles(root)).toContain("maestro");
    expect(fileTree(root)).toEqual(before);
    expect(read(root, CONFIG)).toBe(content);
  });

  it.each(EMPTY)("holding %s is completed by setup like a new project", (_, content, comments) => {
    const fresh = project();
    setup(fresh);
    const root = project();
    write(root, CONFIG, content);

    const result = setup(root);

    expect(result.exitCode).toBe(0);
    expect(result.report).not.toContain("not read");
    const completed = read(root, CONFIG);
    expect(parseDocument(completed).errors).toEqual([]);
    expect(parseDocument(completed).toJS()).toEqual(parseDocument(read(fresh, CONFIG)).toJS());
    for (const comment of comments) expect(completed).toContain(comment);
    expect(agentFiles(root)).toEqual(["antagonist.md", "executor.md", "maestro.md"]);
    for (const file of agentFiles(root)) {
      expect(read(root, `.claude/agents/${file}`)).toBe(read(fresh, `.claude/agents/${file}`));
    }

    setup(root);
    expect(read(root, CONFIG)).toBe(completed);
    expect(messages(root, "config")).toEqual([]);
    expect(profiles(root)).toBe("");
  });
});

describe("a non-text value where the maestro's profile expects a path", () => {
  it.each([[3], [null], [{ a: 1 }]])("is a profile problem in capability.skills: %j", (item) => {
    const root = seeded();
    setConfig(root, "maestro.capability.skills.value", [item]);

    expect(() => setup(root)).not.toThrow();
    expect(() => diagnoseMaestroProject(root)).not.toThrow();
    expect(profiles(root)).toContain("maestro: capability.skills — must be a list of paths");
  });

  it.each(["identity.description", "instruction.behavior", "instruction.additional_behavior"])("is a profile problem in %s", (property) => {
    for (const value of [3, null, ["a.md"], { a: 1 }]) {
      const root = seeded();
      setConfig(root, `maestro.${property}.value`, value);

      expect(() => setup(root)).not.toThrow();
      expect(() => diagnoseMaestroProject(root)).not.toThrow();
      expect(profiles(root)).toContain(`maestro: ${property} — must be a path to a file`);
    }
  });
});

describe("a non-text item in a subagent's capability.skills", () => {
  it.each([[3], [null], [{ a: 1 }]])("refuses the list without throwing: %j", (item) => {
    const root = listed([entry("dev", "executor", { capability: { skills: set([item]) } }), REVIEWER]);
    const result = setup(root);

    expect(result.report).toContain("maestro.subagents refused, no agent file written: dev: capability.skills");
    expect(result.report).toContain("must be a list of paths");
    expect(agentFiles(root)).toEqual([]);
    expect(profiles(root)).toContain("capability.skills");
  });
});

describe("a file whose content goes into an agent definition", () => {
  const SECRET = "TOKEN=do-not-print";

  function outsideFile(): string {
    const path = join(mkdtempSync(join(tmpdir(), "crs-out-")), "secret.md");
    writeFileSync(path, `${SECRET}\n`);
    return path;
  }

  /** Each way of pointing at a file that must not be read, as the path to declare. */
  const SOURCES: [string, (root: string) => string, string][] = [
    ["a path out of the project", (root) => {
      write(dirname(root), `${root.split("/").at(-1)}-out.md`, SECRET);
      return `../${root.split("/").at(-1)}-out.md`;
    }, "resolves outside the project"],
    ["a symlink out of the project", (root) => {
      symlinkSync(outsideFile(), join(root, "link.md"));
      return "link.md";
    }, "resolves outside the project"],
    [".env", (root) => (write(root, ".env", SECRET), ".env"), "is an environment file"],
    [".env.local", (root) => (write(root, "conf/.env.local", SECRET), "conf/.env.local"), "is an environment file"],
    ["a symlink to .env", (root) => {
      write(root, ".env", SECRET);
      symlinkSync(join(root, ".env"), join(root, "notes.md"));
      return "notes.md";
    }, "is an environment file"],
  ];

  const leaked = (root: string, report: string) =>
    [report, profiles(root), ...diagnoseMaestroProject(root).map((f) => f.message)].join("\n").includes(SECRET) ||
    agentFiles(root).some((f) => read(root, `.claude/agents/${f}`).includes(SECRET));

  it.each(SOURCES)("is refused for a subagent: %s", (_, source, reason) => {
    for (const [group, key] of [["identity", "description"], ["instruction", "behavior"], ["instruction", "additional_behavior"]] as const) {
      const root = listed([entry("dev", "executor"), REVIEWER]);
      const path = source(root);
      setConfig(root, "maestro.subagents", [
        { ...entry("dev", "executor"), [group]: { ...(group === "identity" ? { name: set("dev") } : {}), [key]: set(path) } },
        REVIEWER,
      ]);
      const result = setup(root);

      expect(result.report).toContain(`dev: ${group}.${key} — file ${reason}: ${path}`);
      expect(agentFiles(root)).toEqual([]);
      expect(leaked(root, result.report)).toBe(false);
    }
  });

  it.each(SOURCES)("is refused for the maestro: %s", (_, source, reason) => {
    for (const key of ["behavior", "additional_behavior"]) {
      const root = seeded();
      const path = source(root);
      setConfig(root, `maestro.instruction.${key}.value`, path);
      const result = setup(root);

      expect(result.report).toContain(`agent maestro not projected: instructions file ${reason}: ${path}`);
      expect(agentFiles(root)).toEqual(["antagonist.md", "executor.md"]);
      expect(profiles(root)).toContain(`instruction.${key} — file ${reason}: ${path}`);
      expect(leaked(root, result.report)).toBe(false);
    }
  });

  it("is refused for the maestro's description by doctor", () => {
    const root = seeded();
    write(root, ".env", SECRET);
    setConfig(root, "maestro.identity.description.value", ".env");

    expect(profiles(root)).toContain("identity.description — file is an environment file: .env");
  });

  it("is refused for a default subagent whose behavior file links out of the project", () => {
    const root = seeded();
    const behavior = ".maestro/subagents/executor/behavior.md";
    rmSync(join(root, behavior));
    symlinkSync(outsideFile(), join(root, behavior));
    const result = setup(root);

    expect(result.report).toContain(`agent executor not projected: instructions file resolves outside the project: ${behavior}`);
    expect(agentFiles(root)).toEqual(["antagonist.md", "maestro.md"]);
    expect(leaked(root, result.report)).toBe(false);
  });

  it("is read through a symlink that stays inside the project", () => {
    const root = seeded();
    write(root, "docs/real.md", "linked rule\n");
    symlinkSync(join(root, "docs/real.md"), join(root, "rule.md"));
    setConfig(root, "maestro.instruction.additional_behavior.value", "rule.md");
    setup(root);

    expect(read(root, ".claude/agents/maestro.md")).toContain("linked rule");
  });
});

describe("workflow paths and branch prefix", () => {
  const refused = (key: string, value: string) => {
    const root = seeded();
    setConfig(root, `workflow.${key}`, value);
    const defaults: Record<string, string> = { "ticket.branch_prefix": "feat/", "docs.root": "docs", "docs.adr": "docs/adr" };
    const [block, name] = key.split(".") as [string, string];

    expect((readWorkflow(root).settings as any)[block][name]).toBe(defaults[key]);
    expect(setup(root).report).toContain(`workflow.${key} must be`);
    expect(messages(root, "config").join("\n")).toContain(`workflow.${key} must be`);
  };
  const accepted = (key: string, value: string) => {
    const root = seeded();
    setConfig(root, `workflow.${key}`, value);
    const [block, name] = key.split(".") as [string, string];

    expect((readWorkflow(root).settings as any)[block][name]).toBe(value);
    expect(messages(root, "config")).toEqual([]);
  };

  it.each(["-x/", "/feat/", "a..b/", "../", "feat /", "feat;rm", "$(x)/", "feat/\n", "café/"])("refuses the prefix %j", (value) =>
    refused("ticket.branch_prefix", value),
  );
  it.each(["", "fix/", "team/a.b_c-1/"])("accepts the prefix %j", (value) => accepted("ticket.branch_prefix", value));

  for (const key of ["docs.root", "docs.adr"]) {
    it.each(["", "-docs", "/abs", "..", "../out", "docs/../..", "my docs", "docs;ls"])(`refuses ${key} %j`, (value) => refused(key, value));
    it.each(["wiki", "a/b_c-1", ".docs", "a..b", "docs/"])(`accepts ${key} %j`, (value) => accepted(key, value));
  }
});

describe("a subagent name", () => {
  it("refuses the list when longer than 64 characters", () => {
    const name = "a".repeat(65);
    const root = listed([entry(name, "executor"), REVIEWER]);
    const result = setup(root);

    expect(result.report).toContain("identity.name — is longer than 64 characters");
    expect(agentFiles(root)).toEqual([]);
  });

  it("may have 64 characters", () => {
    const name = "a".repeat(64);
    const root = listed([entry(name, "executor"), REVIEWER]);
    setup(root);

    expect(agentFiles(root)).toContain(`${name}.md`);
  });

  it.each([
    ["executor", "antagonist"],
    ["antagonist", "executor"],
  ])("%s is refused for the %s role", (name, role) => {
    const other = role === "executor" ? REVIEWER : entry("dev", "executor");
    const root = listed([entry(name, role), other]);
    const result = setup(root);

    expect(result.report).toContain(`${name}: identity.name — is only for the ${name} role`);
    expect(agentFiles(root)).toEqual([]);
  });

  it("may be the name of its own role", () => {
    const root = listed([entry("executor", "executor"), entry("antagonist", "antagonist")]);
    setup(root);

    expect(agentFiles(root)).toEqual(["antagonist.md", "executor.md", "maestro.md"]);
  });
});

describe("an optional antagonist disabled with an empty list", () => {
  function withoutAntagonist(tools?: string[]): string {
    const root = seeded();
    setConfig(root, "agents.antagonist.enabled", false);
    setConfig(root, "workflow.antagonist.mandatory", false);
    if (tools) setConfig(root, "agents.maestro.tools", tools);
    setup(root);
    return read(root, ".claude/agents/maestro.md");
  }

  it("is not allowed to the maestro, which is told there is none", () => {
    const definition = withoutAntagonist();

    expect(definition).toContain("tools: Agent(executor), AskUserQuestion, Read");
    const section = definition.slice(definition.indexOf("## Subagents"));
    expect(section).toMatch(/no antagonist: delegate none/);
    expect(section).toMatch(/human's approval alone closes the gate/);
    expect(section).toMatch(/"Skips and overrides" in `AUDIT\.md`/);
    expect(section).not.toMatch(/replace/);
  });

  it.each([
    [["Agent", "Read"], "tools: Agent(executor), Read\n"],
    [["Read, Agent(executor, antagonist, scout)"], "tools: Read, Agent(executor, scout)\n"],
    [["Agent(antagonist)", "Read"], "tools: Read\n"],
  ])("is left out of %j", (tools, line) => {
    expect(withoutAntagonist(tools)).toContain(line);
  });

  it("stays allowed while mandatory", () => {
    const root = seeded();
    setConfig(root, "agents.antagonist.enabled", false);
    setup(root);

    const definition = read(root, ".claude/agents/maestro.md");
    expect(definition).toContain("Agent(executor, antagonist)");
    expect(definition).not.toContain("## Subagents");
  });
});

describe("the maestro's tool items", () => {
  const definitionOf = (root: string, tools: string[]) => {
    setConfig(root, "agents.maestro.tools", tools);
    setup(root);
    return read(root, ".claude/agents/maestro.md");
  };

  // Declared items, the line with a subagent list, the line without an antagonist.
  const CASES: [string[], string, string][] = [
    [["Agent(executor), Read, Bash(git *)"], "Agent(dev, reviewer), Read, Bash(git *)", "Agent(executor), Read, Bash(git *)"],
    [["Agent(executor, antagonist), Read"], "Agent(dev, reviewer), Read", "Agent(executor), Read"],
    [["Task(executor, antagonist)", "Read"], "Agent(dev, reviewer), Read", "Agent(executor), Read"],
    [["Agent (executor, antagonist)", "Read"], "Agent(dev, reviewer), Read", "Agent(executor), Read"],
    [["Read Task (antagonist) Bash(echo (a, b))", "TaskStop"], "Read, Agent(dev, reviewer), Bash(echo (a, b)), TaskStop", "Read, Bash(echo (a, b)), TaskStop"],
    [["Task", "Read"], "Agent(dev, reviewer), Read", "Agent(executor), Read"],
    [["Agent(*)", "Read"], "Agent(dev, reviewer), Read", "Agent(executor), Read"],
    [["Agent(executor antagonist)", "Read"], "Agent(dev, reviewer), Read", "Agent(executor), Read"],
    [["Read, Agent(executor, antagonist"], "Read, Agent(dev, reviewer)", "Read, Agent(executor)"],
  ];

  it.each(CASES)("%j is narrowed to a subagent list", (tools, line) => {
    const root = listed([entry("dev", "executor"), REVIEWER]);

    expect(definitionOf(root, tools)).toContain(`tools: ${line}\n`);
  });

  it.each(CASES)("%j does not allow a skipped antagonist", (tools, _, line) => {
    const root = seeded();
    setConfig(root, "agents.antagonist.enabled", false);
    setConfig(root, "workflow.antagonist.mandatory", false);

    expect(definitionOf(root, tools)).toContain(`tools: ${line}\n`);
  });
});
