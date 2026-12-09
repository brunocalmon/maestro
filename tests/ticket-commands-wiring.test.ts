import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const text = (path: string): string => readFileSync(resolve(__dirname, "..", path), "utf8");

describe("the ticket commands are wired into the instructions", () => {
  it("ticket-init runs `maestro ticket init` after `maestro task open` and keeps the .env check", () => {
    const s = text("resources/skills/ticket-init/SKILL.md");
    expect(s).toMatch(/maestro ticket init --ticket <ticket-id> --mode <mode>/);
    expect(s).toMatch(/stop at a `FAIL`/);
    expect(s).toMatch(/\.env/);
    expect(s).not.toMatch(/copy `docs\/_template\/` to/);
    expect(s).toMatch(/maestro ticket init --ticket <ticket-id> --adopt/);
    expect(s).toMatch(/no `PROGRESS\.yaml`/);
  });

  it("ticket-verify checks before the PR is ready and records the phase state", () => {
    const s = text("resources/skills/ticket-verify/SKILL.md");
    expect(s).toMatch(/maestro ticket check.*before.*gh pr ready|before.*gh pr ready.*maestro ticket check/s);
    expect(s).toMatch(/`WARN`/);
    expect(s).toMatch(/maestro ticket progress set/);
    expect(s).toMatch(/maestro ticket status/);
  });

  it("the maestro behavior and the rules file name `maestro ticket status` for the Wayfinder", () => {
    expect(text("resources/agents/maestro/behavior.md")).toMatch(/maestro ticket status/);
    expect(text("resources/skills/delegate/workflow-rules.md")).toMatch(/maestro ticket status/);
    expect(text("resources/skills/delegate/SKILL.md")).toMatch(/maestro ticket status/);
  });
});
