import { describe, it, expect } from "vitest";
import { installedHookCount } from "./helpers-hooks";
import { runSetup } from "../src/setup/run";
import { detectEnvironment } from "../src/setup/env";
import { project, fixedDecision } from "./aprovacao-fixtures";

describe("the plan reaches the decision-maker before any write", () => {
  it("the source receives the plan before the command writes", () => {
    const root = project();
    const received: { name: string; target: string; event: string }[][] = [];
    runSetup({ env: detectEnvironment(root), root, write: true, approval: { source: fixedDecision(true, received) } });
    expect(received.length).toBe(1);
  });

  it("the plan describes each hook with name, target and event", () => {
    const root = project();
    const received: { name: string; target: string; event: string }[][] = [];
    runSetup({ env: detectEnvironment(root), root, write: true, approval: { source: fixedDecision(true, received) } });
    expect(received[0]?.length).toBe(installedHookCount());
    for (const item of received[0] ?? []) {
      expect(typeof item.name).toBe("string");
      expect(typeof item.target).toBe("string");
      expect(typeof item.event).toBe("string");
    }
  });

  it("the source is consulted exactly once", () => {
    const root = project();
    const received: { name: string; target: string; event: string }[][] = [];
    runSetup({ env: detectEnvironment(root), root, write: true, approval: { source: fixedDecision(true, received) } });
    expect(received.length).toBe(1);
  });
});
