import { describe, it, expect } from "vitest";
import { readdirSync, writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runSetup } from "../src/setup/run";
import { RECORD_PATH } from "../src/setup/record";
import { readRecordFile } from "../src/setup/write";
import { diagnoseMaestroProject } from "../src/doctor/maestro";
import { diagnoseExtensions } from "../src/extensions/diagnose";
import { insertAnchor, computeChecksum } from "../src/extensions/anchor";
import { realTargetFileEnvironment } from "../src/extensions/create";
import { readExtensionRegistry, writeExtensionRegistry, realChecksumEnvironment, type ExtensionArtifact } from "../src/extensions/registry";
import { readTrace } from "../src/telemetry/read";
import { claudeEnv, project, readSettings, entriesFor } from "./helpers-hooks";
import { read } from "./helpers-skills";

const inlineEntry = {
  matcher: "guard-secrets",
  hooks: [{ type: "command", command: "#!/usr/bin/env bash\n# >>> hook fragment\necho x\n# <<< hook fragment\nexit 0" }],
};
const userEntry = { matcher: "Bash", hooks: [{ type: "command", command: "echo mine" }] };

/** Settings, record, instruction files and registry in the shapes earlier releases wrote. */
function oldInstall(): string {
  const root = project(JSON.stringify({ permissions: { allow: ["Bash"] }, hooks: { PreToolUse: [inlineEntry, userEntry] } }));
  mkdirSync(resolve(root, ".maestro"), { recursive: true });
  writeFileSync(resolve(root, RECORD_PATH), JSON.stringify({
    target: "claude-code",
    version: "1.0.0",
    hooks: [{ name: "guard-secrets", target: ".claude/settings.json", version: "1.0.0", installedAt: "1970-01-01T00:00:00.000Z", event: "PreToolUse" }],
  }));
  const artifacts: ExtensionArtifact[] = [];
  const block = (name: string, target: string, content: string, text: string): string => {
    artifacts.push({ category: "extension", name, target, content, checksum: computeChecksum(content), createdAt: "2026-09-01T00:00:00.000Z" });
    return insertAnchor(text, "extension", name, content);
  };
  writeFileSync(resolve(root, "CLAUDE.md"), block("router", "CLAUDE.md", "## maestro\n\nearlier router", "# My project\n\nMy CLAUDE notes.\n"));
  writeFileSync(resolve(root, "AGENTS.md"), block("agents-pointer", "AGENTS.md", "read CLAUDE.md", "# Agents\n\nMy AGENTS notes.\n"));
  writeExtensionRegistry({ ...readExtensionRegistry(realChecksumEnvironment(root)), artifacts }, realChecksumEnvironment(root));
  return root;
}

const setup = (root: string) => runSetup({ env: claudeEnv, root, write: true, previous: readRecordFile(root, RECORD_PATH) });

function doctor(root: string) {
  readTrace(root);
  diagnoseExtensions(readExtensionRegistry(realChecksumEnvironment(root)), realTargetFileEnvironment(root), []);
  return diagnoseMaestroProject(root);
}

describe("files in an earlier release's format", () => {
  it("setup and doctor do not throw, and user entries and text survive", () => {
    const root = oldInstall();
    expect(() => doctor(root)).not.toThrow();
    expect(() => setup(root)).not.toThrow();
    expect(() => setup(root)).not.toThrow();
    expect(() => doctor(root)).not.toThrow();

    const settings = readSettings(root);
    expect((settings as { permissions?: unknown }).permissions).toEqual({ allow: ["Bash"] });
    expect(settings.hooks.PreToolUse).toContainEqual(userEntry);
    expect(settings.hooks.PreToolUse).toContainEqual(inlineEntry);
    expect(entriesFor(settings, "PreToolUse", "guard-secrets")).toHaveLength(1);
    expect(read(root, "CLAUDE.md")).toContain("My CLAUDE notes.");
    expect(read(root, "CLAUDE.md")).toContain("earlier router");
    expect(read(root, "AGENTS.md")).toContain("My AGENTS notes.");
    expect(read(root, "AGENTS.md")).toContain("read CLAUDE.md");
  });
});

describe("unreadable settings.json after a matching install", () => {
  it("doctor reports it; setup runs again and keeps the original in quarantine", () => {
    const root = project();
    setup(root);
    writeFileSync(resolve(root, ".claude", "settings.json"), "{ not json");
    expect(doctor(root)).toContainEqual(expect.objectContaining({ level: "FAIL", message: ".claude/settings.json is not valid JSON" }));

    setup(root);
    const dir = resolve(root, ".maestro", "quarantine");
    const kept = readdirSync(dir).filter((f) => f.endsWith("-settings.json"));
    expect(kept).toHaveLength(1);
    expect(readFileSync(resolve(dir, kept[0]!), "utf8")).toBe("{ not json");
    expect(() => readSettings(root)).not.toThrow();
  });
});
