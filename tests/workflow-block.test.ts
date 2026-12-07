import { describe, it, expect } from "vitest";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { runSetup } from "../src/setup/run";
import { diagnoseMaestroProject } from "../src/doctor/maestro";
import { removeAnchor } from "../src/extensions/anchor";
import * as router from "../src/extensions/router";
import { claudeEnv, project } from "./helpers-hooks";
import { read, block, count, registry } from "./helpers-skills";

const build = (): string => (router as unknown as { buildWorkflowBlock?: () => string }).buildWorkflowBlock?.() ?? "";
const setup = (root: string) => runSetup({ env: claudeEnv, root, write: true });
const missing = (root: string) => diagnoseMaestroProject(root).filter((f) => f.message === "expected block missing: workflow");

describe("workflow block", () => {
  it("states the fallback rules and points at the skills, without ids of this repository", () => {
    const text = build();
    expect(text).toMatch(/`main` must equal `origin\/main`/);
    expect(text).toMatch(/remove the merged worktree/);
    expect(text).toMatch(/real findings/);
    expect(text).toMatch(/Wayfinder block[\s\S]*next-session prompt/);
    expect(text).toContain(".claude/skills/delegate/workflow-rules.md");
    expect(text).not.toMatch(/CLAUDE-KIT|\bD\d+\b|\bRN?F-\d+|ADR[- ]?\d+/);
  });

  it("setup writes it once in AGENTS.md, also on a second run", () => {
    const root = project();
    setup(root);
    setup(root);
    expect(block(root, "AGENTS.md", "workflow")).toBe(build());
    expect(count(read(root, "AGENTS.md"), "extension:workflow:start")).toBe(1);
    expect(registry(root).artifacts.filter((a) => a.name === "workflow")).toHaveLength(1);
  });

  it("doctor expects it", () => {
    const root = project();
    setup(root);
    expect(missing(root)).toEqual([]);
    writeFileSync(resolve(root, "AGENTS.md"), removeAnchor(read(root, "AGENTS.md"), "extension", "workflow"));
    expect(missing(root)).toHaveLength(1);
  });
});
