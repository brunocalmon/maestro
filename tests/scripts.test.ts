import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const manifest = () => JSON.parse(readFileSync(resolve(__dirname, "../package.json"), "utf8"));

describe("the suite runs via the required script", () => {
  it("exposes test:tdd, as the framework's enforcement requires in a Node project", () => {
    expect(manifest().scripts?.["test:tdd"]).toBeDefined();
  });

  it("makes test:tdd invoke Vitest", () => {
    expect(manifest().scripts["test:tdd"]).toMatch(/\bvitest\b/);
  });

  it("also exposes the build script, which the suite depends on", () => {
    expect(manifest().scripts?.build).toBeDefined();
  });
});
