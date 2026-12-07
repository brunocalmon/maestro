import { describe, it, expect } from "vitest";
import { resolveChannel } from "../src/approval/context";
import { fixedContext } from "./aprovacao-fixtures";

describe("with a terminal, the question is asked", () => {
  it("the chosen channel is the interactive one", () => {
    expect(resolveChannel(fixedContext(true))).toBe("interactive");
  });

  it("the choice depends only on the injected context", () => {
    expect(resolveChannel(fixedContext(true))).toBe(resolveChannel(fixedContext(true)));
  });

  it("a declared terminal never results in the document channel", () => {
    expect(resolveChannel(fixedContext(true))).not.toBe("document");
  });
});
