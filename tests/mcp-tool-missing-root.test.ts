import { describe, it, expect } from "vitest";
import { executeSetup } from "../src/mcp/tool";
import { fileTree, disposableProject } from "./mcp-fixtures";

describe("invoking without project_root writes nothing", () => {
  it("returns an error", async () => {
    expect((await executeSetup({})).isError).toBe(true);
  });

  it("names the missing parameter", async () => {
    const r = await executeSetup({});
    expect(JSON.stringify(r.content)).toMatch(/project_root/);
  });

  it("creates no file anywhere", async () => {
    const neighbor = disposableProject();
    const before = fileTree(neighbor);
    await executeSetup({});
    expect(fileTree(neighbor)).toEqual(before);
  });
});
