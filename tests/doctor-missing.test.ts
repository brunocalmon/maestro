import { describe, it, expect } from "vitest";
import { inspectDependencies } from "../src/doctor";
import { noBackends } from "./backends-fixtures";

// code-review-graph absent from both sources; the npm ones resolve normally.
const noCrg = {
  resolveNpm: (name: string) =>
    ({ skills: "1.5.26" })[name as "skills"] ?? null,
  resolveLocalPython: () => null,
  resolveOnPath: () => null,
};

const crg = () => inspectDependencies(noCrg, undefined, noBackends).results.find((r) => r.name === "code-review-graph");

describe("doctor fails, naming the absent one", () => {
  it("names code-review-graph as absent", () => {
    expect(crg()?.present).toBe(false);
  });

  it("explains that the tool comes from uv, not npm", () => {
    expect(String(crg()?.hint)).toMatch(/uv/i);
  });

  it("keeps the approved npm dependencies, isolating the failure", () => {
    const npm = inspectDependencies(noCrg, undefined, noBackends).results.filter((r) => r.layer === "npm");
    expect(npm.every((r) => r.present)).toBe(true);
  });

  it("fails the set, with a non-zero exit code", () => {
    expect(inspectDependencies(noCrg, undefined, noBackends).exitCode).not.toBe(0);
  });
});
