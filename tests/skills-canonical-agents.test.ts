import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { runSetup } from "../src/setup/run";
import { buildSkillsAddArgs } from "../src/skills/install";
import { inspectSkills } from "../src/skills/inventory";
import { claudeEnv, project } from "./helpers-hooks";
import { skill, claudeSkill } from "./helpers-skills";

const opts = { upstream: { contextModeHooksJson: null } };

describe("matt-pocock instalado com -a universal em .agents/skills", () => {
  it("argv do instalador e inventário em .agents/skills", () => {
    const args = buildSkillsAddArgs("mattpocock/skills");
    expect(args[args.indexOf("-a") + 1]).toBe("universal");
    expect(args).toContain("--copy");
    const root = project();
    skill(root, ".agents/skills", "only-in-agents");
    expect(inspectSkills(root).dirs).toContain("only-in-agents");
  });
});

describe("sync antigo .claude → .agents deixa de existir", () => {
  it("skill só em .claude não é copiada para .agents", () => {
    const root = project();
    skill(root, ".claude/skills", "local-only");
    runSetup({ env: claudeEnv, root, write: true, ...opts });
    expect(existsSync(resolve(root, ".agents", "skills", "local-only"))).toBe(false);
    expect(claudeSkill(root, "local-only")).toContain("local-only");
  });
});
