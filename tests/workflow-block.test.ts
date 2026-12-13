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
  it("says that each logbook entry carries a Records line", () => {
    expect(build()).toMatch(/LOGBOOK\.md` entry carries `- Records: <paths>` or `- Records: none: <reason>`/);
  });

  it("states the fallback rules and points at the skills, without ids of this repository", () => {
    const text = build();
    expect(text).toMatch(/default branch must equal its remote counterpart.*no remote/);
    expect(text).not.toMatch(/\bmain\b/);
    expect(text).toMatch(/transition is the merge of a ticket's PR.*phase's PR.*no PR.*confirmation/);
    expect(text).toMatch(/Remove the old worktree directly only when.*merge is confirmed.*clean.*unpushed.*`\.env`.*scheduled.*Otherwise ask/);
    expect(text).toMatch(/next worktree only when.*agreed.*up-to-date default branch/);
    expect(text).toMatch(/real findings/);
    expect(text).toMatch(/`maestro task open`.*`maestro task close`.*state each step/);
    expect(text).toMatch(/Clean up.*only after `verify` is green on the updated default branch/);
    expect(text).toMatch(/defect.*issue recording the origin.*priority decides/);
    expect(text).toMatch(/Before `close`, list the ignored paths.*`--allow-ignored <path>`.*disposable.*never a `\.env`.*LOGBOOK.*by hand/);
    expect(text).toMatch(/Wayfinder block \(not the `wayfinder` skill\)[\s\S]*next-session prompt/);
    expect(text).toMatch(/`maestro ticket status`.*paste/);
    expect(text).toMatch(/`maestro ticket progress set`.*phase/);
    expect(text).toMatch(/`maestro ticket check` before a phase gate and before `gh pr ready`/);
    expect(text).toMatch(/cannot force/);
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
