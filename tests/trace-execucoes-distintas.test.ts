import { describe, it, expect } from "vitest";
import { generateId } from "../src/telemetry/trace";

describe("the real generator doesn't repeat values", () => {
  const many = () => Array.from({ length: 500 }, () => generateId());

  it("no value repeats among them", () => {
    const v = many();
    expect(new Set(v).size).toBe(v.length);
  });

  it("none contains a file path", () => {
    for (const v of many()) expect(v).not.toMatch(/[/\\]/);
  });

  it("two consecutive values differ", () => {
    expect(generateId()).not.toBe(generateId());
  });
});
