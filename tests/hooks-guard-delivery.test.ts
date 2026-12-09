import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, rmSync, statSync, symlinkSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { runSetup } from "../src/setup/run";
import { readRecordFile } from "../src/setup/write";
import { RECORD_PATH } from "../src/setup/record";
import { computeChecksum } from "../src/extensions/anchor";
import { diagnoseMaestroProject } from "../src/doctor/maestro";
import { claudeEnv, entriesFor, readSettings } from "./helpers-hooks";
import { runScript, scriptFor, MCP_SHELL, TERMINAL } from "./helpers-shell-guards";
import { configuredProject, executableFile, installed, temporary } from "./helpers-workflow-guards";

const EDIT_GUARDS = ["guard-ticket-branch", "guard-approval-gate"];
const GUARDS = [...EDIT_GUARDS, "guard-pr-draft", "guard-push", "stop-logbook", "guard-delegation-plan", "guard-docs-layout"];
const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");

describe("setup delivers the workflow guards", () => {
  it("writes the script, the settings entry, the checksum and the record, once", () => {
    const root = configuredProject();
    const settings = readSettings(root);
    const registry = JSON.parse(read(root, ".maestro/extensions.json")) as { artifacts: { name: string; checksum: string }[] };
    const record = readRecordFile(root, RECORD_PATH)!;
    for (const name of GUARDS) {
      const script = read(root, `.maestro/hooks/${name}.sh`);
      expect(statSync(installed(root, name)).mode & 0o111).not.toBe(0);
      expect(script).toContain(`MAESTRO_BIN_maestro='${resolve(__dirname, "..", "dist", "cli.js")}'`);
      expect(entriesFor(settings, name === "stop-logbook" ? "Stop" : "PreToolUse", name)).toHaveLength(1);
      expect(registry.artifacts.find((a) => a.name === `hook:${name}`)?.checksum).toBe(computeChecksum(script));
      expect(record.hooks.map((h) => h.name)).toContain(name);
    }

    const files = [".claude/settings.json", ".maestro/extensions.json", RECORD_PATH, ...GUARDS.map((n) => `.maestro/hooks/${n}.sh`)];
    const before = files.map((f) => read(root, f));
    runSetup({ env: claudeEnv, root, write: true, previous: record });
    expect(files.map((f) => read(root, f))).toEqual(before);
  });

  it("matches the editing tools, and for the branch guard the shell tools", () => {
    const settings = readSettings(configuredProject());
    const matches = (name: string, tool: string) =>
      new RegExp(`^(${entriesFor(settings, "PreToolUse", name)[0]!.matcher})$`).test(tool);
    for (const tool of ["Edit", "Write", "MultiEdit", "NotebookEdit"]) for (const name of EDIT_GUARDS) expect(matches(name, tool)).toBe(true);
    for (const tool of ["Bash", MCP_SHELL, TERMINAL]) expect(matches("guard-ticket-branch", tool)).toBe(true);
    expect(matches("guard-approval-gate", "Bash")).toBe(false);
    for (const tool of ["Bash", MCP_SHELL, TERMINAL]) expect(matches("guard-pr-draft", tool)).toBe(true);
    expect(matches("guard-pr-draft", "Edit")).toBe(false);
    for (const tool of ["Bash", MCP_SHELL, TERMINAL]) expect(matches("guard-push", tool)).toBe(true);
    expect(matches("guard-push", "Edit")).toBe(false);
    for (const tool of ["Edit", "Write", "MultiEdit", "NotebookEdit", "Bash", MCP_SHELL, TERMINAL]) expect(matches("guard-docs-layout", tool)).toBe(true);
    expect(matches("guard-docs-layout", "Read")).toBe(false);
  });

  it("doctor reports a missing script, and the fallback block names each", () => {
    const root = configuredProject();
    for (const name of GUARDS) expect(read(root, "AGENTS.md")).toContain(`\`${name}\``);
    for (const name of GUARDS) {
      rmSync(installed(root, name));
      const messages = diagnoseMaestroProject(root).filter((f) => f.level === "FAIL").map((f) => f.message).join("\n");
      expect(messages).toMatch(new RegExp(`hook script that no longer exists.*${name}`));
      expect(messages).toContain(`no installed script: ${name}`);
    }
  });
});

describe.each(GUARDS)("%s finds maestro", (name) => {
  const root = configuredProject();
  // The warnings are the script's own, so any event reaches them.
  const event = { cwd: root, tool_name: "Write", tool_input: { file_path: join(root, "src", "a.ts") } };
  const basics = ["bash", "cat", "tr", "sed", "head", "node", "git"];
  /** A PATH with only what the script needs, so no `maestro` of this machine is found. */
  const path = (...extra: string[]) => {
    const bin = temporary("guards-path-");
    for (const tool of basics) {
      const real = tool === "node" ? process.execPath : `/usr/bin/${tool}`;
      if (existsSync(real)) symlinkSync(real, join(bin, tool));
    }
    return [...extra, bin].join(":");
  };
  const run = (bins: Record<string, string | null>, PATH: string) => runScript(scriptFor(name, bins), event, root, { PATH });
  // `guard-push` asks instead of denying; the event has no permission mode, so its ask is a refusal too.
  const refusal = name === "guard-push" ? "maestro-ask" : "maestro-deny";

  it("allows with a warning when there is none", () => {
    const r = run({}, path());
    expect(r.status).toBe(0);
    expect(r.stderr).toContain(`${name}: maestro was not found`);
  });

  it("falls back to PATH when the recorded path is gone", () => {
    const fake = executableFile("maestro", `echo '${refusal}: from PATH'`);
    const r = run({ maestro: "/nonexistent/dist/cli.js" }, path(dirname(fake)));
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("from PATH");
  });

  it("prefers the recorded path", () => {
    const recorded = executableFile("recorded", `echo '${refusal}: from record'`);
    const fake = executableFile("maestro", `echo '${refusal}: from PATH'`);
    const r = run({ maestro: recorded }, path(dirname(fake)));
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("from record");
  });

  it.each([1, 2, 127])("allows with a warning when the call exits %i", (code) => {
    const broken = executableFile("maestro", `echo 'unrecognized command' >&2; exit ${code}`);
    const r = run({ maestro: broken }, path());
    expect(r.status).toBe(0);
    expect(r.stderr).toContain(`${name}: the call to maestro failed (exit ${code})`);
  });
});
