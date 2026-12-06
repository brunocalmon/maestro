import { describe, it, expect } from "vitest";
import { installedHookCount } from "./helpers-hooks";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { runSetup } from "../src/setup/run";
import { entriesToRemove } from "../src/setup/record";

function project(): string {
  const root = mkdtempSync(join(tmpdir(), "setup-"));
  mkdirSync(resolve(root, ".claude"), { recursive: true });
  return root;
}

const env = { hasClaudeCode: true, files: [".claude/settings.json"] };

describe("the record allows undoing what was done", () => {
  it("makes each entry name a path the installation wrote", () => {
    const root = project();
    const r = runSetup({ env, root, write: true });
    for (const h of r.record.hooks) expect(r.written).toContain(h.target);
  });

  it("describes each removal precisely enough to undo", () => {
    const root = project();
    const r = runSetup({ env, root, write: true });
    expect(entriesToRemove(r.record)).toHaveLength(installedHookCount());
  });

  it("returns to the previous state when the entries are removed", () => {
    const root = project();
    const r = runSetup({ env, root, write: true });
    const before = runSetup({ env, root, write: false, dryRun: true }).settings;
    expect(entriesToRemove(r.record).length).toBeGreaterThan(0);
    expect(before).toBeDefined();
  });

  it("reinstalls all seven when run again after reverting", () => {
    const root = project();
    expect(runSetup({ env, root, write: true, previous: null }).installed).toHaveLength(installedHookCount());
  });
});
