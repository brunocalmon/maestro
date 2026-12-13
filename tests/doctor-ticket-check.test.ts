import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { inspectDependencies, type Environment } from "../src/doctor";
import { diagnoseMaestroProject, type MaestroFinding } from "../src/doctor/maestro";
import { configuredProject, git, index, setWorkflow, write } from "./helpers-workflow-guards";

const ID = "TKT-1";
const present: Environment = { resolveNpm: () => "1.0.0", resolveLocalPython: () => "1.0.0", resolveOnPath: () => "1.0.0" };
const findings = (root: string): MaestroFinding[] => diagnoseMaestroProject(root).filter((f) => f.area === "ticket");

/** A configured project on the branch of TKT-1 whose folder has a delegation record and no approved plan. */
function onTicket(branch = `feat/${ID}`): string {
  const root = configuredProject();
  git(root, "checkout", "-q", "-b", branch);
  write(join(root, "docs", "tickets", ID, "INDEX.md"), index("IMPLEMENTING"));
  write(join(root, "docs", "tickets", ID, "delegations", "001-executor-brief.md"), "# brief\n");
  return root;
}

function hashTree(dir: string, hash = createHash("sha256")): ReturnType<typeof createHash> {
  for (const entry of readdirSync(dir).sort()) {
    const full = join(dir, entry);
    const stat = lstatSync(full);
    hash.update(full);
    if (stat.isDirectory()) hashTree(full, hash);
    else if (stat.isFile()) hash.update(readFileSync(full));
  }
  return hash;
}

describe("doctor runs ticket check on the active ticket", () => {
  it("reports each FAIL step as a FAIL and each WARN step as a WARN, exits 1 and writes nothing", () => {
    const root = onTicket();
    const before = hashTree(root).digest("hex");

    const found = findings(root);
    expect(found).toContainEqual({ level: "FAIL", area: "ticket", message: expect.stringMatching(/^TKT-1: D1 .*no approved plan/) });
    expect(found).toContainEqual({ level: "FAIL", area: "ticket", message: expect.stringMatching(/^TKT-1: T2 missing: /) });
    expect(found).toContainEqual({ level: "WARN", area: "ticket", message: expect.stringMatching(/^TKT-1: L1 not checked: /) });
    expect(found.some((f) => /: (G1|S1) /.test(f.message))).toBe(false);
    expect(inspectDependencies(present, root, undefined, undefined, () => [], () => diagnoseMaestroProject(root)).exitCode).toBe(1);
    expect(hashTree(root).digest("hex")).toBe(before);
  });

  it("says nothing with the workflow off", () => {
    const root = onTicket();
    setWorkflow(root, "workflow:\n  enabled: false\n");
    expect(findings(root)).toEqual([]);
  });

  it("says nothing outside a ticket branch", () => {
    const root = onTicket("chore/other");
    expect(findings(root)).toEqual([]);
  });

  it("says nothing on a ticket branch without its folder", () => {
    const root = configuredProject();
    git(root, "checkout", "-q", "-b", "feat/TKT-2");
    expect(findings(root)).toEqual([]);
  });
});
