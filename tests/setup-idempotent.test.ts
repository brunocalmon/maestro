import { describe, it, expect } from "vitest";
import { installedHookCount } from "./helpers-hooks";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { runSetup } from "../src/setup/run";

// suite never writes into the real repository it runs from.
function project(): string {
  const root = mkdtempSync(join(tmpdir(), "setup-"));
  mkdirSync(resolve(root, ".claude"), { recursive: true });
  return root;
}

const env = { hasClaudeCode: true, files: [".claude/settings.json"] };

describe("rerunning doesn't duplicate", () => {
  it("leaves the target's configuration identical on the second run", () => {
    const root = project();
    const one = runSetup({ env, root, write: true });
    const two = runSetup({ env, root, write: true, previous: one.record });
    expect(two.settings).toEqual(one.settings);
  });

  it("reports it was already configured", () => {
    const root = project();
    const one = runSetup({ env, root, write: true });
    expect(runSetup({ env, root, write: true, previous: one.record }).report).toMatch(/already|unchanged/i);
  });

  it("doesn't add a duplicate entry to the record", () => {
    const root = project();
    const one = runSetup({ env, root, write: true });
    const two = runSetup({ env, root, write: true, previous: one.record });
    expect(two.record.hooks).toHaveLength(installedHookCount());
  });

  it("doesn't recreate the local copy that already exists", () => {
    const root = project();
    const one = runSetup({ env, root, write: true });
    expect(runSetup({ env, root, write: true, previous: one.record }).bridged).toBe(false);
  });
});
