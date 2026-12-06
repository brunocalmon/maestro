import { describe, it, expect } from "vitest";
import { readLock, toRecordEntries } from "../src/skills/record";
import { projectWithSkills, writeLock, MATTPOCOCK_SET } from "./skills-fixtures";

describe("each set appears with its provenance", () => {
  const prepare = () => {
    const root = projectWithSkills();
    writeLock(root, MATTPOCOCK_SET);
    return root;
  };

  it("each installed set appears named", () => {
    const names = toRecordEntries(readLock(prepare())).map((e) => e.name).sort();
    expect(names).toEqual([...MATTPOCOCK_SET].sort());
  });

  it("carries the source it came from", () => {
    for (const e of toRecordEntries(readLock(prepare()))) expect(e.source).toBe("mattpocock/skills");
  });

  it("carries the provenance read from the lockfile, without recomputing", () => {
    for (const e of toRecordEntries(readLock(prepare()))) {
      expect(e.computedHash).toBe(`hash-${e.name}`);
      expect(e.skillPath).toContain(e.name);
    }
  });
});
