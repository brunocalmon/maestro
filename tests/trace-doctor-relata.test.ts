import { describe, it, expect } from "vitest";
import { inspectDependencies } from "../src/doctor";
import { project, writeRecord, oldRecord, FIXED_ID } from "./trace-fixtures";
import { noBackends } from "./backends-fixtures";

const env = { resolveNpm: () => "1.0.0", resolveLocalPython: () => "2.3.7", resolveOnPath: () => null };
const noExtensions = () => [];

function report(root: string) {
  return inspectDependencies(env, root, noBackends, noExtensions);
}

describe("the identifier appears in the diagnosis", () => {
  const withTrace = () => {
    const root = project();
    writeRecord(root, { ...oldRecord(), trace: FIXED_ID });
    return root;
  };

  it("the report names the recorded identifier", () => {
    expect(report(withTrace()).trace?.kind).toBe("identified");
  });

  it("the named value is the one from the record", () => {
    const t = report(withTrace()).trace;
    expect(t?.kind === "identified" ? t.trace : null).toBe(FIXED_ID);
  });

  it("the dependency report remains", () => {
    expect(report(withTrace()).results.length).toBeGreaterThan(0);
  });
});
