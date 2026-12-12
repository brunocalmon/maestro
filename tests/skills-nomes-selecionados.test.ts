import { describe, it, expect } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { realSkillsExecutor } from "../src/skills/executor";
import { buildSkillsAddArgs } from "../src/skills/install";

/** A source on disk, so the real installer runs without the network. */
function localSource(names: string[]): string {
  const source = mkdtempSync(join(tmpdir(), "crs-source-"));
  for (const name of names) {
    mkdirSync(join(source, name), { recursive: true });
    writeFileSync(join(source, name, "SKILL.md"), `---\nname: ${name}\ndescription: a test skill\n---\nbody\n`);
  }
  return source;
}

describe("the real installer takes a list of skill names", () => {
  it("installs only the listed ones", () => {
    process.env.DISABLE_TELEMETRY = "1";
    const root = mkdtempSync(join(tmpdir(), "crs-target-"));
    const source = localSource(["alpha", "beta", "gamma"]);

    const result = realSkillsExecutor()(buildSkillsAddArgs(source, ["alpha", "gamma"]), root);

    expect(result?.status).toBe(0);
    expect(["alpha", "beta", "gamma"].filter((n) => existsSync(join(root, ".agents", "skills", n)))).toEqual(["alpha", "gamma"]);
  });
});
