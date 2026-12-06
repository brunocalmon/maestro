import { describe, it, expect } from "vitest";
import { installSkills } from "../src/skills/install";
import { fileTree, projectWithSkills, fakeExecutor, outsideProject } from "./skills-fixtures";

describe("nothing is written outside the root", () => {
  it("the user's directory stays the same, including where the global form would write", async () => {
    const root = projectWithSkills();
    const before = outsideProject();
    await installSkills({ root, source: "mattpocock/skills", execute: fakeExecutor("success", root).fn });
    expect(outsideProject()).toEqual(before);
  });

  it("files only appear inside the project", async () => {
    const root = projectWithSkills();
    const neighbor = projectWithSkills("crs-neighbor-");
    const beforeNeighbor = fileTree(neighbor);
    await installSkills({ root, source: "mattpocock/skills", execute: fakeExecutor("success", root).fn });
    expect(fileTree(neighbor)).toEqual(beforeNeighbor);
  });

  it("the invocation never builds the global form", async () => {
    const root = projectWithSkills();
    const ex = fakeExecutor("success", root);
    await installSkills({ root, source: "mattpocock/skills", execute: ex.fn });
    for (const args of ex.calls) {
      expect(args).not.toContain("-g");
      expect(args).not.toContain("--global");
    }
  });
});
