import { describe, expect, it } from "vitest";
import { chmodSync, existsSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { diagnoseMaestroProject } from "../src/doctor/maestro";
import { entriesFor, readSettings } from "./helpers-hooks";
import { runScript, scriptFor, type RunResult } from "./helpers-shell-guards";
import {
  ENABLED, configuredProject, executableFile, git, installed, setWorkflow, temporary, worktree,
} from "./helpers-workflow-guards";

const GUARD = "guard-fresh-session";
const RECORD = "record-fresh-session";

const records = (root: string): string => join(root, ".git", "maestro", "fresh-session");
const recorded = (root: string): string[] =>
  existsSync(records(root))
    ? readdirSync(records(root), { recursive: true, encoding: "utf8" }).filter((p) => statSync(join(records(root), p)).isFile())
    : [];

const startEvent = (id: string, type: string, session = "s1", cwd?: string) =>
  ({ session_id: session, cwd, hook_event_name: "SubagentStart", agent_id: id, agent_type: type });

const start = (project: string, id: string, type: string, session = "s1", from = project): RunResult =>
  runScript(installed(project, RECORD), startEvent(id, type, session, from), from);

const tool = (project: string, tool_name: string, tool_input: Record<string, unknown>, session = "s1", from = project): RunResult =>
  runScript(installed(project, GUARD), { session_id: session, cwd: from, tool_name, tool_input }, from);

const agent = (project: string, name: string, type: string, session = "s1") =>
  tool(project, "Agent", { name, subagent_type: type, prompt: "brief" }, session);

const send = (project: string, to: string, session = "s1", from = project) =>
  tool(project, "SendMessage", { to, message: "one more thing" }, session, from);

const allowed = (r: RunResult) => {
  expect(r).toMatchObject({ status: 0, stdout: "", stderr: "" });
};

const refused = (r: RunResult, to: string, type: string) => {
  expect(r.status).toBe(2);
  expect(r.stderr).toContain(`${GUARD}: SendMessage to ${to} refused.`);
  expect(r.stderr).toMatch(/^Rule: .*no executor or antagonist session is continued or reused/m);
  expect(r.stderr).toMatch(new RegExp(`^Found: .*${type}`, "m"));
  expect(r.stderr).toMatch(/^Do: delegate to a new subagent with a new briefing/m);
};

describe("guard-fresh-session refuses continuing an executor or antagonist", () => {
  const project = configuredProject();

  it.each(["executor", "antagonist"])("refuses a message to the ID of an %s", (type) => {
    allowed(start(project, `id-${type}`, type));
    refused(send(project, `id-${type}`), `id-${type}`, type);
  });

  it.each(["executor", "antagonist"])("refuses a message to the name given to an %s", (type) => {
    allowed(agent(project, `name-${type}`, type));
    refused(send(project, `name-${type}`), `name-${type}`, type);
  });

  it("keeps refusing a name later given to another type", () => {
    allowed(agent(project, "shared", "executor"));
    allowed(agent(project, "shared", "general-purpose"));
    refused(send(project, "shared"), "shared", "executor");
  });

  it("allows a recipient with no record", () => {
    allowed(send(project, "nobody"));
    allowed(send(project, "main"));
    allowed(tool(project, "SendMessage", { message: "no recipient" }));
  });

  it.each(["general-purpose", "plugin:executor", "Executor", "executor-2", "antagonist "])("ignores the type %j", (type) => {
    const before = recorded(project);
    allowed(start(project, `other-${type}`, type));
    allowed(agent(project, `named-${type}`, type));
    expect(recorded(project)).toEqual(before);
    allowed(send(project, `other-${type}`));
    allowed(send(project, `named-${type}`));
  });

  it("records nothing for an Agent call without a name or an event without a session", () => {
    const before = recorded(project);
    allowed(tool(project, "Agent", { subagent_type: "executor", prompt: "brief" }));
    allowed(runScript(installed(project, RECORD), { cwd: project, agent_id: "x", agent_type: "executor" }, project));
    expect(recorded(project)).toEqual(before);
  });

  it("does not take a tool call made inside a subagent for its start", () => {
    const before = recorded(project);
    allowed(runScript(
      installed(project, GUARD),
      { session_id: "s1", cwd: project, tool_name: "Agent", agent_id: "caller", agent_type: "executor", tool_input: {} },
      project,
    ));
    expect(recorded(project)).toEqual(before);
  });

  it("keeps sessions apart", () => {
    allowed(start(project, "only-in-a", "executor", "a"));
    allowed(send(project, "only-in-a", "b"));
    refused(send(project, "only-in-a", "a"), "only-in-a", "executor");
  });

  it("does not depend on the current directory of the call", () => {
    allowed(start(project, "from-project", "executor"));
    const elsewhere = temporary("fresh-elsewhere-");
    refused(
      runScript(
        installed(project, GUARD),
        { session_id: "s1", cwd: elsewhere, tool_name: "SendMessage", tool_input: { to: "from-project" } },
        project,
      ),
      "from-project", "executor",
    );
  });
});

describe("the records", () => {
  it("live in the common git directory, shared by linked worktrees, and leave the tree clean", () => {
    const project = configuredProject();
    git(project, "add", "-A");
    git(project, "commit", "-q", "-m", "setup");
    const tree = worktree(project, "feat/AB-1");
    setWorkflow(tree, ENABLED);
    const before = git(project, "status", "--porcelain", "--untracked-files=all");
    allowed(runScript(installed(project, RECORD), startEvent("shared-id", "executor", "s1", tree), tree));
    expect(recorded(project)).toHaveLength(1);
    expect(git(project, "status", "--porcelain", "--untracked-files=all")).toBe(before);
    refused(send(project, "shared-id"), "shared-id", "executor");
  });

  it("never leave their folder, whatever the event holds", () => {
    const project = configuredProject();
    const hostile = ["../../../../escape", "/etc/escape", "..", "a/b", "x".repeat(5000), "n\u0000ul"];
    for (const value of hostile) {
      allowed(start(project, value, "executor", value));
      allowed(agent(project, value, "antagonist", value));
    }
    for (const path of recorded(project)) expect(path).toMatch(/^[0-9a-f]{64}\/[0-9a-f]{64}\.(executor|antagonist)$/);
    expect(recorded(project)).toHaveLength(hostile.length * 2);
    expect(readdirSync(join(project, ".git", "maestro"))).toEqual(["fresh-session"]);
    expect(existsSync(join(project, "escape"))).toBe(false);
    expect(send(project, "../../../../escape", "../../../../escape").status).toBe(2);
  });

  it("lose nothing when subagents start at the same time", async () => {
    const project = configuredProject();
    const ids = Array.from({ length: 24 }, (_, i) => `parallel-${i}`);
    const codes = await Promise.all(ids.map((id) => new Promise<number | null>((done) => {
      const child = spawn("bash", [installed(project, RECORD)], {
        cwd: project, env: { ...process.env, CLAUDE_PROJECT_DIR: project }, stdio: ["pipe", "ignore", "ignore"],
      });
      child.on("close", done);
      child.stdin.end(JSON.stringify(startEvent(id, "executor", "s1", project)));
    })));
    expect(codes).toEqual(ids.map(() => 0));
    expect(recorded(project)).toHaveLength(ids.length);
  }, 60_000);

  it("allows with a warning when they cannot be written", () => {
    const project = configuredProject();
    const common = join(project, ".git");
    chmodSync(common, 0o500);
    try {
      const r = start(project, "unwritable", "executor");
      expect(r.status).toBe(0);
      expect(r.stderr).toContain(`${RECORD}: the call to maestro failed`);
    } finally {
      chmodSync(common, 0o700);
    }
  });
});

describe("nothing happens", () => {
  const silent = (project: string) => {
    allowed(start(project, "quiet", "executor"));
    allowed(agent(project, "quiet-name", "executor"));
    expect(recorded(project)).toEqual([]);
    allowed(send(project, "quiet"));
  };

  it.each([
    ["workflow off", "workflow:\n  enabled: false\n"],
    ["no workflow block", "language:\n  default: en_US\n"],
    ["unreadable config", "workflow: [\n"],
  ])("with %s", (_, yaml) => {
    const project = configuredProject();
    setWorkflow(project, yaml);
    silent(project);
  });

  it("without a config", () => {
    const project = configuredProject();
    rmSync(join(project, ".maestro", "config.yaml"));
    silent(project);
  });

  it("ignores earlier records once the workflow is off", () => {
    const project = configuredProject();
    allowed(start(project, "was-on", "executor"));
    setWorkflow(project, "workflow:\n  enabled: false\n");
    allowed(send(project, "was-on"));
  });

  it("outside git", () => {
    const project = configuredProject();
    rmSync(join(project, ".git"), { recursive: true });
    silent(project);
  });
});

describe("setup delivers the two hooks", () => {
  it("installs them on their events, covered by doctor and the fallback text", () => {
    const root = configuredProject();
    const settings = readSettings(root);
    const [guard] = entriesFor(settings, "PreToolUse", GUARD);
    const [record] = entriesFor(settings, "SubagentStart", RECORD);
    const matches = (name: string) => new RegExp(`^(${guard!.matcher})$`).test(name);
    expect(["SendMessage", "Agent"].every(matches)).toBe(true);
    expect(["Bash", "Edit"].some(matches)).toBe(false);
    expect(record).toBeDefined();
    expect("matcher" in record!).toBe(false);
    for (const name of [GUARD, RECORD]) {
      expect(readFileSync(join(root, "AGENTS.md"), "utf8")).toContain(`\`${name}\``);
      rmSync(installed(root, name));
      const messages = diagnoseMaestroProject(root).filter((f) => f.level === "FAIL").map((f) => f.message).join("\n");
      expect(messages).toContain(`no installed script: ${name}`);
    }
  });
});

describe.each([GUARD, RECORD])("%s without a working maestro", (name) => {
  const root = configuredProject();
  const event = { session_id: "s1", cwd: root, tool_name: "SendMessage", tool_input: { to: "x" } };
  /** A PATH with only what the script needs, so no `maestro` of this machine is found. */
  const path = () => {
    const bin = temporary("fresh-path-");
    for (const needed of ["bash", "cat", "tr", "sed", "head"]) symlinkSync(`/usr/bin/${needed}`, join(bin, needed));
    return bin;
  };
  const run = (bins: Record<string, string | null>) => runScript(scriptFor(name, bins), event, root, { PATH: path() });

  it("allows with a warning when there is none", () => {
    const r = run({});
    expect(r.status).toBe(0);
    expect(r.stderr).toContain(`${name}: maestro was not found`);
  });

  it.each([1, 2])("allows with a warning when the call exits %i", (code) => {
    const r = run({ maestro: executableFile("maestro", `exit ${code}`) });
    expect(r.status).toBe(0);
    expect(r.stderr).toContain(`${name}: the call to maestro failed (exit ${code})`);
  });
});
