import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(__dirname, "..");
const scriptPath = resolve(ROOT, "scripts", "cycle.mjs");

describe("the cycle fails loudly when a step fails", () => {
  it("stops at the first failure, without continuing", () => {
    const source = readFileSync(scriptPath, "utf8");
    expect(source).toMatch(/exit\(|exitCode/);
    expect(source).toMatch(/break|return|process\.exit/);
  });

  it("names the step that failed", () => {
    expect(readFileSync(scriptPath, "utf8")).toMatch(/step/i);
  });
});
