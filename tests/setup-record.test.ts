import { describe, it, expect } from "vitest";
import { installedHookCount } from "./helpers-hooks";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { readRecord, writeRecord } from "../src/setup/record";
import { runSetup } from "../src/setup/run";

function project(): string {
  const root = mkdtempSync(join(tmpdir(), "setup-"));
  mkdirSync(resolve(root, ".claude"), { recursive: true });
  return root;
}

const env = { hasClaudeCode: true, files: [".claude/settings.json"] };

describe("the record names what was written", () => {
  it("records the seven installed hooks", () => {
    const r = readRecord(runSetup({ env, root: project(), write: true }).record);
    expect(r.hooks).toHaveLength(installedHookCount());
  });

  it("declares target, version and date in each entry", () => {
    for (const h of readRecord(runSetup({ env, root: project(), write: true }).record).hooks) {
      expect(h.target).toBeTruthy();
      expect(h.version).toBeTruthy();
      expect(Date.parse(h.installedAt)).not.toBeNaN();
    }
  });

  it("names the target detection chose", () => {
    expect(readRecord(runSetup({ env, root: project(), write: true }).record).target).toMatch(/claude/i);
  });

  it("reads back what it wrote without losing information", () => {
    const original = readRecord(runSetup({ env, root: project(), write: true }).record);
    expect(readRecord(writeRecord(original))).toEqual(original);
  });
});
