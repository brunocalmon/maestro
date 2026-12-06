import { describe, it, expect } from "vitest";
import { recommend } from "../src/models/recommend";
import { backendsFake, capacityFake, ollamaAbsent } from "./models-fixtures";

describe("an absent ollama is reported", () => {
  it("with ollama absent, the recommended local model is null", () => {
    const r = recommend(backendsFake([]), ollamaAbsent, capacityFake(10));
    expect(r.localModel).toBeNull();
    expect(r.report).toMatch(/ollama was not found/i);
  });
});
