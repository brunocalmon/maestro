import { describe, it, expect } from "vitest";
import { mkdtempSync, mkdirSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

/**
 * Real end to end: no `Executor` is injected. This is the same command the
 * person responsible ran by hand to discover that `setup` never installed
 * anything — generous timeout because real subprocesses run under
 * full-suite load.
 *
 * `input` approves via standard input: since the setup gate reopened,
 * `formatSetup()` also wires in real `approval`, and without this the run
 * would be read as an empty document — refused, no write.
 */
describe("maestro setup, end to end, no fixture", () => {
  it("installs skills and hooks without requiring a project framework", () => {
    const root = mkdtempSync(join(tmpdir(), "crs-e2e-"));
    mkdirSync(join(root, ".claude"), { recursive: true });
    const cli = resolve(__dirname, "..", "dist", "cli.js");

    const r = spawnSync("node", [cli, "setup", "--alias", "e2e-person"], {
      cwd: root,
      encoding: "utf8",
      input: JSON.stringify({ approved: true }),
      timeout: 120_000,
    });
    expect(r.status).toBe(0);
    expect(readFileSync(join(root, ".maestro", "state", "user.yaml"), "utf8")).toBe("alias: e2e-person\n");

    const skills = existsSync(join(root, ".claude", "skills")) ? readdirSync(join(root, ".claude", "skills")) : [];
    expect(skills.some((n) => n === "ask-matt" || n === "code-review")).toBe(true);
    expect(skills.some((n) => n.startsWith("framework-"))).toBe(false);

    expect(existsSync(join(root, ".project-context"))).toBe(false);
    expect(existsSync(join(root, ".agents", "skills"))).toBe(true);
    expect(existsSync(join(root, "CLAUDE.md"))).toBe(true);
    expect(existsSync(join(root, "AGENTS.md"))).toBe(true);
  }, 120_000);
});
