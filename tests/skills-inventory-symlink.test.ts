import { describe, it, expect } from "vitest";
import { inspectSkills } from "../src/skills/inventory";
import { projectWithSkills, replaceWithSymlink } from "./skills-fixtures";

describe("a set present as a link is treated as invalid", () => {
  it("the link is detected", () => {
    const root = projectWithSkills();
    replaceWithSymlink(root, "sample-skill");
    expect(inspectSkills(root).symlinks.length).toBeGreaterThan(0);
  });

  it("the result is invalid", () => {
    const root = projectWithSkills();
    replaceWithSymlink(root, "sample-skill");
    expect(inspectSkills(root).ok).toBe(false);
  });

  it("the reason cites that the content needs to live inside the project", () => {
    const root = projectWithSkills();
    replaceWithSymlink(root, "sample-skill");
    expect(inspectSkills(root).reason ?? "").toMatch(/inside the project|link/i);
  });
});
