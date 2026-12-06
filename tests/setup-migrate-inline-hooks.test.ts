import { describe, it, expect } from "vitest";
import { runSetup } from "../src/setup/run";
import { claudeEnv, project, readSettings, entriesFor, legacyEntry, corpusHook } from "./helpers-hooks";

const LEGACY_BY_EVENT: Record<string, string[]> = {
  PreToolUse: ["guard-destructive", "guard-secrets", "protect-authorship"],
  PostToolUse: ["code-review-graph-update"],
};

function legacySettings(): string {
  const hooks: Record<string, unknown[]> = {};
  for (const [event, names] of Object.entries(LEGACY_BY_EVENT)) hooks[event] = names.map((n) => legacyEntry(n, `# fragmento de ${n}`));
  return JSON.stringify({ permissions: { allow: ["Bash"] }, hooks }, null, 2);
}

describe("formato inline antigo é migrado sem duplicatas", () => {
  it("remove as 4 entradas antigas, instala uma nova por hook e relata a contagem", () => {
    const root = project(legacySettings());
    const result = runSetup({ env: claudeEnv, root, write: true });
    const s = readSettings(root);
    const all = Object.values(s.hooks).flat();
    expect(all.filter((e) => e.hooks[0]!.command.includes(">>> hook fragment"))).toHaveLength(0);
    for (const name of ["guard-destructive", "guard-secrets", "protect-authorship"]) expect(entriesFor(s, "PreToolUse", name), name).toHaveLength(1);
    expect(result.report).toMatch(/\b4 .*(migrad|migrated)|migrad[ao]s?: 4/i);
    expect((s as { permissions?: unknown }).permissions).toEqual({ allow: ["Bash"] });
  });
});

describe("nome coincidente sem marcador não é tocado", () => {
  it("preserva a entrada de terceiro que só coincide no matcher", () => {
    const foreign = { matcher: "guard-secrets", hooks: [{ type: "command", command: "echo ok" }] };
    const root = project(JSON.stringify({ hooks: { PreToolUse: [foreign] } }));
    runSetup({ env: claudeEnv, root, write: true });
    const s = readSettings(root);
    expect(s.hooks.PreToolUse).toContainEqual(foreign);
    expect(corpusHook("guard-secrets").event).toBe("before-shell");
  });
});
