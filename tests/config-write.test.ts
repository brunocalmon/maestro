import { describe, it, expect } from "vitest";
import { readFileSync, mkdtempSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ensureConfigFile } from "../src/config/write";
import { createExtension, realTargetFileEnvironment } from "../src/extensions/create";
import { realChecksumEnvironment } from "../src/extensions/registry";
import { buildRouterBlock, buildAgentsImport } from "../src/extensions/router";

describe("creating config.yaml doesn't depend on other extensions already existing", () => {
  it("creates config.yaml even when router/agents-import are already registered", () => {
    const root = mktemp();
    const registryEnv = realChecksumEnvironment(root);
    const targetEnv = realTargetFileEnvironment(root);
    createExtension({ category: "extension", name: "router", target: "AGENTS.md", content: buildRouterBlock(), registryEnv, targetEnv });
    createExtension({ category: "extension", name: "agents-import", target: "CLAUDE.md", content: buildAgentsImport(), registryEnv, targetEnv });

    ensureConfigFile(root);

    const configPath = join(root, ".maestro", "config.yaml");
    expect(existsSync(configPath)).toBe(true);
    const content = readFileSync(configPath, "utf8");
    expect(content).toContain("default: en_US");
    expect(content).toContain("system:");
  });
});

function mktemp(): string {
  return mkdtempSync(join(tmpdir(), "maestro-config-write-"));
}
