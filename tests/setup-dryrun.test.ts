import { describe, it, expect } from "vitest";
import { installedHookCount } from "./helpers-hooks";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { runSetup } from "../src/setup/run";

// A dry run never writes regardless of root (runSetup returns before any
// disk write), so this file was never observed to pollute the real repo —
// found running it as-is before this edit, git status stayed clean. Fixed
// anyway: root is required on every write:true call unconditionally,
// and it keeps this file from becoming a real defect the moment dryRun's
// own early return ever changes.
function project(): string {
  const root = mkdtempSync(join(tmpdir(), "setup-"));
  mkdirSync(resolve(root, ".claude"), { recursive: true });
  return root;
}

const env = { hasClaudeCode: true, files: [".claude/settings.json"] };
const dryRun = () => runSetup({ env, root: project(), write: true, dryRun: true });

describe("a dry run doesn't write", () => {
  it("lists the seven hooks that would be installed and their targets", () => {
    expect(dryRun().planned).toHaveLength(installedHookCount());
    for (const h of dryRun().planned) expect(h.target).toBeTruthy();
  });

  it("creates or changes no file at all", () => {
    expect(dryRun().written).toEqual([]);
  });

  it("doesn't write the record", () => {
    expect(dryRun().record).toBeNull();
  });
});
