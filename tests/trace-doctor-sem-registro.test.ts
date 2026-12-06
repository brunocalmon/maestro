import { describe, it, expect } from "vitest";
import { inspectDependencies } from "../src/doctor";
import { readTrace } from "../src/telemetry/read";
import { project } from "./trace-fixtures";
import { noBackends } from "./backends-fixtures";

const env = { resolveNpm: () => "1.0.0", resolveLocalPython: () => "2.3.7", resolveOnPath: () => null };
const noExtensions = () => [];

describe("doctor doesn't fabricate an identifier", () => {
  it("with no record, the read reports absence", () => {
    expect(readTrace(project()).kind).toBe("absent");
  });

  it("the report doesn't name any identifier", () => {
    const t = inspectDependencies(env, project(), noBackends, noExtensions).trace;
    expect(t?.kind).toBe("absent");
    expect(t && "trace" in t).toBe(false);
  });

  it("the dependency diagnosis keeps happening", () => {
    expect(inspectDependencies(env, project(), noBackends, noExtensions).results.length).toBeGreaterThan(0);
  });
});
