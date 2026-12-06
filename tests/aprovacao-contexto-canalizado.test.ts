import { describe, it, expect } from "vitest";
import { resolveChannel } from "../src/approval/context";
import { fixedContext } from "./aprovacao-fixtures";

describe("without a terminal, the decision comes from the document", () => {
  it("the chosen channel is the document one", () => {
    expect(resolveChannel(fixedContext(false))).toBe("document");
  });

  it("absence of a terminal never results in the interactive channel", () => {
    expect(resolveChannel(fixedContext(false))).not.toBe("interactive");
  });

  it("the choice is deterministic for the same context", () => {
    const ctx = fixedContext(false);
    expect(resolveChannel(ctx)).toBe(resolveChannel(ctx));
  });
});
