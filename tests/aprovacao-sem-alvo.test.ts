import { describe, it, expect } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runSetup } from "../src/setup/run";
import { detectEnvironment } from "../src/setup/env";
import { fileTree, project, decisionThatThrowsIfCalled } from "./aprovacao-fixtures";

describe("with no evidence of target use, nothing is decided", () => {
  const noTarget = () => mkdtempSync(join(tmpdir(), "crs-ap-no-target-"));

  it("a source that would throw if called isn't triggered", () => {
    const root = noTarget();
    expect(() => runSetup({ env: detectEnvironment(root), root, write: true, approval: { source: decisionThatThrowsIfCalled() } })).not.toThrow();
  });

  it("the report states that only Claude Code is supported", () => {
    const root = noTarget();
    const r = runSetup({ env: detectEnvironment(root), root, write: true, approval: { source: decisionThatThrowsIfCalled() } });
    expect(r.report).toContain("only Claude Code is supported");
  });

  it("control: the same source is actually consulted with a target present, proving the mechanism exists", () => {
    const withTarget = project();
    const r = runSetup({ env: detectEnvironment(withTarget), root: withTarget, write: true, approval: { source: decisionThatThrowsIfCalled() } });
    expect(r.exitCode).not.toBe(0);
  });

  it("the exit code is 1 and nothing is written", () => {
    const root = noTarget();
    const r = runSetup({ env: detectEnvironment(root), root, write: true, approval: { source: decisionThatThrowsIfCalled() } });
    expect(r.exitCode).toBe(1);
    expect(fileTree(root)).toEqual([]);
  });
});
