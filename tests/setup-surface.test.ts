import { describe, it, expect } from "vitest";
import { COMMANDS } from "../src/cli";

const FORBIDDEN = ["mcp", "serve", "approve", "agent", "model", "orchestrate"];

describe("this fatia doesn't deliver another one's capability", () => {
  it("offers version identification, verification and configuration", () => {
    // The list grows as later slices land — `plan` arrived with the orchestration plan.
    // What this still guards is the case below: no command from a slice that
    // hasn't been delivered yet shows up here by accident.
    expect(Object.keys(COMMANDS).sort()).toEqual(["doctor", "extension", "plan", "recommend", "report", "run", "setup", "version"]);
  });

  it("offers no surface from the following fatias", () => {
    expect(Object.keys(COMMANDS).filter((c) => FORBIDDEN.includes(c))).toEqual([]);
  });

  it("exposes configuration as a dispatchable function", () => {
    expect(COMMANDS.setup).toBeTypeOf("function");
  });
});
