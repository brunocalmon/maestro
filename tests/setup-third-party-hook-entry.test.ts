import { describe, it, expect } from "vitest";
import { runSetup } from "../src/setup/run";
import { claudeEnv, project, readSettings, corpusHook } from "./helpers-hooks";

describe("a matching name alone does not make an entry ours", () => {
  it("keeps a third-party entry whose matcher equals a hook name", () => {
    const foreign = { matcher: "guard-secrets", hooks: [{ type: "command", command: "echo ok" }] };
    const root = project(JSON.stringify({ hooks: { PreToolUse: [foreign] } }));
    runSetup({ env: claudeEnv, root, write: true });
    const s = readSettings(root);
    expect(s.hooks.PreToolUse).toContainEqual(foreign);
    expect(corpusHook("guard-secrets").event).toBe("before-shell");
  });
});
