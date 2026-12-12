import { describe, it, expect } from "vitest";
import { detectTarget } from "../src/hooks/detect";
import { runSetup } from "../src/setup/run";

const noEvidence = { hasClaudeCode: false, files: [] as string[] };
const withEvidence = { hasClaudeCode: true, files: [".claude/settings.json"] };

describe("with no target evidence, nothing is written", () => {
  it("doesn't recognize a target when evidence is missing", () => {
    expect(detectTarget(noEvidence).found).toBe(false);
  });

  it("writes no file at all and fails", () => {
    const r = runSetup({ env: noEvidence, write: false });
    expect(r.written).toEqual([]);
    expect(r.exitCode).toBe(1);
  });

  it("says only Claude Code is supported, what was looked for and how to force it", () => {
    const r = runSetup({ env: noEvidence, write: false });
    expect(r.report).toContain("only Claude Code is supported");
    expect(r.report).toContain(".claude/");
    expect(r.report).toContain("maestro setup --target claude-code");
  });

  it("a dry run follows the same rule", () => {
    const r = runSetup({ env: noEvidence, write: true, dryRun: true });
    expect(r.exitCode).toBe(1);
    expect(r.planned).toEqual([]);
  });

  it("doesn't create a local subsystem copy", () => {
    expect(runSetup({ env: noEvidence, write: false }).bridged).toBe(false);
  });

  it("recognizes the target when the evidence exists", () => {
    expect(detectTarget(withEvidence).found).toBe(true);
  });
});

describe("an explicit target skips evidence entirely", () => {
  // A brand-new project can never satisfy the evidence requirement:
  // .claude/ is what setup would create, so it can't already exist there.
  // The explicit target is the only path that works on that project.
  it("recognizes the target with no filesystem evidence at all", () => {
    const d = detectTarget(noEvidence, "claude-code");
    expect(d.found).toBe(true);
    expect(d.target).toBe("claude-code");
  });

  it("names the flag as the reason, not evidence", () => {
    expect(detectTarget(noEvidence, "claude-code").reason).toMatch(/--target/);
  });

  it("refuses an unknown target instead of guessing", () => {
    const d = detectTarget(noEvidence, "some-editor-nobody-made");
    expect(d.found).toBe(false);
    expect(d.reason).toMatch(/unknown target/);
  });

  it("writes when the explicit target is passed to runSetup, evidence or not", () => {
    const r = runSetup({ env: noEvidence, write: false, target: "claude-code" });
    expect(r.exitCode).toBe(0);
    expect(r.planned.length).toBeGreaterThan(0);
  });
});
