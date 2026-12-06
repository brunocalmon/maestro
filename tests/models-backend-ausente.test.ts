import { describe, it, expect } from "vitest";
import { recommend } from "../src/models/recommend";
import { backendsFake, capacityFake, ollamaAbsent } from "./models-fixtures";

describe("no backend present is reported, not invented", () => {
  it("with no supported backend present, the recommended backend is null", () => {
    const r = recommend(backendsFake([]), ollamaAbsent, capacityFake(0));
    expect(r.backend).toBeNull();
    expect(r.report).toMatch(/no supported backend/i);
  });
});
