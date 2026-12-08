import { describe, it, expect } from "vitest";
import { installedHookCount } from "./helpers-hooks";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { executeSetup } from "../src/mcp/tool";
import { disposableProject } from "./mcp-fixtures";

describe("with a valid root the tool installs and reports", () => {
  it("lists the installed hooks with their events", async () => {
    const r = await executeSetup({ project_root: disposableProject() });
    expect(r.isError ?? false).toBe(false);
    expect(r.structuredContent?.hooks).toHaveLength(installedHookCount());
    for (const h of r.structuredContent!.hooks) expect(h.event).toMatch(/^(PreToolUse|PostToolUse|Stop|SessionStart|PreCompact|UserPromptSubmit|SubagentStart)$/);
  });

  it("creates the target's configuration file inside the given root", async () => {
    const root = disposableProject();
    await executeSetup({ project_root: root });
    expect(existsSync(join(root, ".claude", "settings.json"))).toBe(true);
  });

  it("creates the installation record inside the given root", async () => {
    const root = disposableProject();
    await executeSetup({ project_root: root });
    expect(existsSync(join(root, ".maestro", "install.json"))).toBe(true);
  });
});
