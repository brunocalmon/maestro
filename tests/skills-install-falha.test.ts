import { describe, it, expect } from "vitest";
import { installSkills } from "../src/skills/install";
import { projectWithSkills, fakeExecutor } from "./skills-fixtures";

describe("the official installer can't run", () => {
  const run = async () => {
    const root = projectWithSkills();
    return installSkills({ root, source: "mattpocock/skills", execute: fakeExecutor("absent", root).fn });
  };

  it("the response states the set wasn't installed", async () => {
    const r = await run();
    expect(r.isError).toBe(true);
    expect(r.installed).toEqual([]);
  });

  it("doesn't claim success", async () => {
    expect((await run()).report).not.toMatch(/installed successfully|completed/i);
  });

  it("the report names the cause", async () => {
    expect((await run()).report).toMatch(/installer|available/i);
  });
});
