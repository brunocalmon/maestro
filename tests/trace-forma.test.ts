import { describe, it, expect } from "vitest";
import { generateId, TRACE_ID_LENGTH } from "../src/telemetry/trace";

describe("the produced value has a predictable shape", () => {
  it("has a fixed length", () => {
    for (let i = 0; i < 50; i++) expect(generateId().length).toBe(TRACE_ID_LENGTH);
  });

  it("uses only hex characters", () => {
    for (let i = 0; i < 50; i++) expect(generateId()).toMatch(/^[0-9a-f]+$/);
  });

  it("the declared length is what the implementation produces", () => {
    expect(TRACE_ID_LENGTH).toBeGreaterThanOrEqual(16);
    expect(generateId().length).toBe(TRACE_ID_LENGTH);
  });
});
