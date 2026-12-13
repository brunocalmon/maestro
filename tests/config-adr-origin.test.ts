import { describe, it, expect } from "vitest";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { runSetup } from "../src/setup/run";
import { detectEnvironment } from "../src/setup/env";
import { readWorkflow } from "../src/config/workflow";
import { fixedDecision, project } from "./aprovacao-fixtures";

const CONFIG = ".maestro/config.yaml";

function setupOver(config: string) {
  const root = project();
  mkdirSync(join(root, ".maestro"), { recursive: true });
  writeFileSync(join(root, CONFIG), config);
  const result = runSetup({ env: detectEnvironment(root), root, write: true, approval: { source: fixedDecision(true) } });
  return { root, report: result.report, text: readFileSync(join(root, CONFIG), "utf8") };
}

describe("workflow.docs.adr_origin_from", () => {
  it("survives a setup that completes the file, and is read", () => {
    const { root, text } = setupOver("workflow:\n  docs:\n    adr_origin_from: 28\n");

    expect(parse(text).workflow.docs).toEqual({ adr_origin_from: 28, root: "docs", adr: "docs/adr" });
    expect(readWorkflow(root).settings.docs.adr_origin_from).toBe(28);
  });

  it("is never added to a file that lacks it", () => {
    const { root, text } = setupOver("");

    expect(text).not.toContain("adr_origin_from");
    expect(readWorkflow(root).settings.docs.adr_origin_from).toBeUndefined();
  });

  it("is reported by setup when invalid, and left as written", () => {
    const { report, text } = setupOver("workflow:\n  docs:\n    adr_origin_from: none\n");

    expect(report).toContain("workflow.docs.adr_origin_from must be a positive integer");
    expect(text).toContain("adr_origin_from: none");
  });
});
