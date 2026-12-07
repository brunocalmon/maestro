import { describe, it, expect } from "vitest";
import { executeSetup } from "../src/mcp/tool";
import { fileTree, emptyDirectory } from "./mcp-fixtures";

describe("a directory with no project marker is refused", () => {
  it("returns an error", async () => {
    expect((await executeSetup({ project_root: emptyDirectory() })).isError).toBe(true);
  });

  it("explains that the path doesn't look like a project", async () => {
    const r = await executeSetup({ project_root: emptyDirectory() });
    expect(JSON.stringify(r.content)).toMatch(/project/i);
  });

  it("creates no file in that directory", async () => {
    const empty = emptyDirectory();
    await executeSetup({ project_root: empty });
    expect(fileTree(empty)).toEqual([]);
  });
});
