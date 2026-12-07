import { describe, it, expect } from "vitest";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { claudeCodeAdapter } from "../src/targets/claude-code";
import { runSetup } from "../src/setup/run";
import { syntheticHook, project, readSettings } from "./helpers-hooks";

const COMPACT = "kind: hook\nname: compact-probe\nevent: before-compact\nraw_command: echo compact";

describe("evento não suportado pelo adaptador é reportado como pulado", () => {
  it("Claude Code instala em PreCompact", () => {
    const hook = syntheticHook(COMPACT);
    const cc = claudeCodeAdapter.formatHooks([hook]);
    expect(cc.skipped).toHaveLength(0);
    expect(cc.settings?.hooks.PreCompact?.[0]?.hooks[0]?.command).toContain("echo compact");

    const hooksDir = mkdtempSync(join(tmpdir(), "hooks-hooks-"));
    writeFileSync(join(hooksDir, "compact-probe.md"), `---\n${COMPACT}\n---\n`);
    const ccRoot = project();
    runSetup({ env: { hasClaudeCode: true, files: [".claude/settings.json"] }, root: ccRoot, write: true, hooksDir });
    expect(readSettings(ccRoot).hooks.PreCompact?.[0]?.hooks[0]?.command).toContain("echo compact");
  });
});
