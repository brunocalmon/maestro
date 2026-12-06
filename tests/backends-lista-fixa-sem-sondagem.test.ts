import { describe, it, expect } from "vitest";
import { detectBackends } from "../src/backends/detect";
import { sourceFake } from "./backends-fixtures";

describe("the supported list is fixed, not discovered in production", () => {
  it("no call beyond resolving presence/version happens", () => {
    const { env, calls } = sourceFake({ pi: "0.84.3" });
    detectBackends(env);
    expect(calls.length).toBeGreaterThan(0);
    for (const c of calls) expect(["presence", "version"]).toContain(c.kind);
  });
});
