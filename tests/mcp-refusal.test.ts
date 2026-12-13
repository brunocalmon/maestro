import { describe, it, expect } from "vitest";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { executeSetup } from "../src/mcp/tool";
import { fileTree } from "./aprovacao-fixtures";

describe("the MCP setup tool on a refused setup", () => {
  it("returns an error with the report text, not a success", async () => {
    // A project with no `.claude/`: a valid root that setup itself refuses.
    const root = mkdtempSync(join(tmpdir(), "crs-mcp-"));
    writeFileSync(join(root, "package.json"), '{"name":"disposable"}\n');

    const result = await executeSetup({ project_root: root });

    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toContain("only Claude Code is supported");
    expect(result.structuredContent).toBeUndefined();
    expect(fileTree(root)).toEqual(["package.json"]);
  });
});
