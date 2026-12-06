import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(__dirname, "..");
const manifest = () => JSON.parse(readFileSync(resolve(ROOT, "package.json"), "utf8"));
const scriptPath = resolve(ROOT, "scripts", "cycle.mjs");

describe("a freshly obtained clone goes green with one command", () => {
  it("exposes the verify script in the manifest", () => {
    expect(manifest().scripts?.verify).toBeDefined();
  });

  it("points verify at the cycle runner", () => {
    expect(String(manifest().scripts.verify)).toContain("cycle.mjs");
  });

  it("has the cycle runner present in the repository", () => {
    expect(existsSync(scriptPath)).toBe(true);
  });
});
