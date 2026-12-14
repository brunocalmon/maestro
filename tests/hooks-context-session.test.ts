import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { chmodSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runSetup } from "../src/setup/run";
import { CONFIG, DEFAULT_CONFIG, REPO, folder, repositoryCopy, runIn, snapshot } from "./config-fixtures";
import { claudeEnv, entriesFor, project, readSettings } from "./helpers-hooks";
import { runScript, scriptFor } from "./helpers-shell-guards";

const HOOK = "maestro-context-session";
const CLI = join(REPO, "dist", "cli.js");

/** The `SessionStart` event, as the Claude Code hooks reference describes it. */
const event = (agentType?: string) => ({
  session_id: "abc123",
  transcript_path: "/home/user/.claude/projects/app/abc123.jsonl",
  cwd: "/home/user/app",
  hook_event_name: "SessionStart",
  source: "startup",
  ...(agentType === undefined ? {} : { agent_type: agentType }),
});

/** A `PATH` with the tools of the script and no `maestro`, plus the given shell scripts. */
function path(scripts: Record<string, string> = {}): string {
  const dir = mkdtempSync(join(tmpdir(), "context-hook-path-"));
  for (const tool of ["bash", "sh", "cat", "tr", "sed", "head", "awk", "node"]) {
    symlinkSync(execFileSync("sh", ["-c", `command -v ${tool}`], { encoding: "utf8" }).trim(), join(dir, tool));
  }
  for (const [name, body] of Object.entries(scripts)) {
    writeFileSync(join(dir, name), `#!/bin/sh\n${body}\n`);
    chmodSync(join(dir, name), 0o755);
  }
  return dir;
}

/** Runs the hook for `root` from another directory, with the given recorded binary and `PATH`. */
function hook(root: string, agentType: string | undefined, recorded: string | null = CLI, PATH = path()) {
  const script = scriptFor(HOOK, recorded === null ? {} : { maestro: recorded });
  return runScript(script, event(agentType), folder(), { CLAUDE_PROJECT_DIR: root, PATH });
}

const output = (context: string) =>
  `${JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: context } })}\n`;

const DRIFT = output('config drift: project.package_manager is empty; detected "npm" (package-lock.json) fix: run maestro config sync');
const silent = { status: 0, stdout: "", stderr: "" };

/** A `maestro` on `PATH` that is the built binary. */
const installed = () => path({ maestro: `exec node '${CLI}' "$@"` });

describe("the session-start hook gives the drift to the maestro", () => {
  it("adds the output of context as one line", () => {
    const root = repositoryCopy();
    const before = snapshot(root);

    expect(hook(root, "maestro")).toMatchObject({ status: 0, stdout: DRIFT, stderr: "" });
    expect(snapshot(root)).toEqual(before);
  });

  it("keeps quotes and backslashes of a value readable", () => {
    const root = folder({
      [CONFIG]: DEFAULT_CONFIG.replace('runtime: ""', `runtime: 'a"b\\c'`),
      "package.json": '{"engines":{"node":"20"}}',
    });

    const context = JSON.parse(hook(root, "maestro").stdout).hookSpecificOutput.additionalContext;

    expect(context).toBe(runIn(root, "context").output.replace("\n", " "));
  });

  it.each([undefined, "executor", "Maestro", "plugin:maestro", ""])("is silent for agent_type %j", (agentType) => {
    const root = repositoryCopy();
    const before = snapshot(root);

    expect(hook(root, agentType)).toMatchObject(silent);
    expect(snapshot(root)).toEqual(before);
  });

  it("is silent with no drift", () => {
    const root = repositoryCopy();
    runIn(root, "config", "sync");

    expect(hook(root, "maestro")).toMatchObject(silent);
  });
});

describe("the session-start hook finds the maestro binary", () => {
  it("takes it from PATH with none recorded", () => {
    expect(hook(repositoryCopy(), "maestro", null, installed())).toMatchObject({ status: 0, stdout: DRIFT, stderr: "" });
  });

  it("takes it from PATH when the recorded one is gone", () => {
    const r = hook(repositoryCopy(), "maestro", "/nowhere/dist/cli.js", installed());

    expect(r).toMatchObject({ status: 0, stdout: DRIFT, stderr: "" });
  });

  it("runs a recorded .js file with node, in the project directory", () => {
    const root = repositoryCopy();
    const script = join(folder(), "cli.js");
    writeFileSync(script, 'process.stdout.write(`config drift: ${process.argv.slice(2)} ${process.cwd()}`);\n');

    expect(hook(root, "maestro", script)).toMatchObject({ status: 0, stdout: output(`config drift: context ${root}`), stderr: "" });
  });

  it.each([
    ["none recorded", null],
    ["the recorded one gone", "/nowhere/dist/cli.js"],
  ])("is silent with no binary on PATH and %s", (_name, recorded) => {
    const root = repositoryCopy();
    const before = snapshot(root);

    expect(hook(root, "maestro", recorded)).toMatchObject(silent);
    expect(snapshot(root)).toEqual(before);
  });

  it("is silent when maestro fails, as one with no context command does", () => {
    const old = path({ maestro: "echo 'unrecognized command'; echo noise >&2; exit 2" });

    expect(hook(repositoryCopy(), "maestro", null, old)).toMatchObject(silent);
  });
});

describe("setup installs the context hook", () => {
  it("as one SessionStart entry, also on a second run", () => {
    const root = project();

    runSetup({ env: claudeEnv, root, write: true });
    runSetup({ env: claudeEnv, root, write: true });

    expect(entriesFor(readSettings(root), "SessionStart", HOOK)).toHaveLength(1);
  });
});
