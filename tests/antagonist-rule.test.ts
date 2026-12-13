import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const TEXTS = [
  "resources/agents/antagonist/behavior.md",
  ...["delegate/SKILL", "delegate/workflow-rules", "ticket-analyze/SKILL", "ticket-tdd/SKILL", "ticket-verify/SKILL"].map((s) => `resources/skills/${s}.md`),
  "resources/templates/delegations/briefing.md",
  "resources/templates/AUDIT.md",
  ...["spec", "operating-guide", "enforcement-matrix"].map((d) => `docs/workflow/${d}.md`),
];

describe("what may reject a delivery (ADR 0032)", () => {
  it.each(TEXTS)("%s states the two causes", (file) => {
    const text = readFileSync(join(root, file), "utf8").replace(/\s+/g, " ").toLowerCase();
    expect(text).toContain("unmet contract item");
    expect(text).toContain("critical finding");
  });

  const flat = (file: string): string => readFileSync(join(root, file), "utf8").replace(/\s+/g, " ");

  it.each(["resources/templates/delegations/briefing.md", "docs/workflow/spec.md"])(
    "%s carries the contract unchanged and lets a WARN block nothing",
    (file) => {
      expect(flat(file)).toContain("carried unchanged");
      expect(flat(file)).toMatch(/`?WARN`? is a suggestion that blocks nothing/);
    },
  );

  it.each(TEXTS)("%s no longer asks for nine PASS", (file) => {
    expect(flat(file)).not.toMatch(/9 ?[x×] ?`?PASS|nine `?PASS|any `?WARN`? or `?FAIL|Antagonist FAIL\/WARN/);
  });
});
