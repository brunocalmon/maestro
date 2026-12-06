import { describe, it, expect } from "vitest";
import { readApprovalRegistry } from "../src/approval/registry";

describe("a corrupted registry is treated as empty, safe failure", () => {
  it("invalid JSON in the registry resolves to an empty list, without throwing", () => {
    const env = { read: () => "{ this isn't json", write: () => {} };
    expect(() => readApprovalRegistry(env)).not.toThrow();
    expect(readApprovalRegistry(env).commands).toEqual([]);
  });

  it("a missing registry (empty read) resolves to an empty list", () => {
    const env = { read: () => "", write: () => {} };
    expect(readApprovalRegistry(env).commands).toEqual([]);
  });
});
