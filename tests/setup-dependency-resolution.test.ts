import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runSetup } from "../src/setup/run";
import { realBridgeEnvironment } from "../src/setup/bridge";
import { packageRoot } from "../src/setup/bridge";
import { disposableProject } from "./mcp-fixtures";

const env = { hasClaudeCode: true, files: [".claude/settings.json"] };

/** Every command a translated hook ended up with, across every event. */
function commandsIn(root: string): string[] {
  const settings = JSON.parse(readFileSync(resolve(root, ".claude", "settings.json"), "utf8")) as {
    hooks: Record<string, { hooks: { command: string }[] }[]>;
  };
  return Object.values(settings.hooks)
    .flat()
    .flatMap((entry) => entry.hooks.map((h) => h.command));
}

describe("the installed hook doesn't depend on PATH for a dependency maestro already knows the location of", () => {
  it("leaves code-review-graph as a bare command when only a global copy exists (no forced local path)", () => {
    const localBin = resolve(packageRoot(), ".venv-crg", "bin", "code-review-graph");
    // This assertion is about the common case in this checkout — global
    // covers it, so nothing should force the (nonexistent) local path.
    if (existsSync(localBin)) return;

    const root = disposableProject();
    runSetup({ env, root, write: true, bridgeEnv: realBridgeEnvironment() });

    // The update hook is a script; with only a global copy, the
    // script must not receive a MAESTRO_BIN_* path and must fall back to PATH.
    const script = readFileSync(resolve(root, ".maestro", "hooks", "code-review-graph-update.sh"), "utf8");
    expect(script).not.toContain("MAESTRO_BIN_code_review_graph=");
    expect(script).toContain("command -v code-review-graph");
  });
});
