import { describe, it, expect } from "vitest";
import { inspectDependencies } from "../src/doctor";

// Injected environment: the result must depend on what's passed in, not on the machine.
const full = {
  resolveNpm: (name: string) =>
    ({ skills: "1.5.26" })[name as "skills"] ?? null,
  resolveLocalPython: () => "2.3.7",
  resolveOnPath: () => "2.3.7",
};

describe("doctor approves a complete environment", () => {
  it("lists the project's dependency", () => {
    const dependencies = inspectDependencies(full, undefined).results;
    expect(dependencies).toHaveLength(1);
  });

  it("reports layer, resolved origin and version for each one", () => {
    const dependencies = inspectDependencies(full, undefined).results;
    for (const r of dependencies) {
      expect(r.layer).toBeDefined();
      expect(r.origin).toMatch(/^(local|global)$/);
      expect(r.version).toBeTruthy();
    }
  });

  it("prefers the local origin when it exists", () => {
    const crg = inspectDependencies(full, undefined).results.find((r) => r.name === "code-review-graph");
    expect(crg?.origin).toBe("local");
  });

  it("approves the environment, with a zero exit code", () => {
    expect(inspectDependencies(full, undefined).exitCode).toBe(0);
  });
});
