/** The built CLI, run where `setup` must refuse: nothing is installed, so no network is used. */
import { afterEach, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

let root: string;
afterEach(() => rmSync(root, { recursive: true, force: true }));

const cli = resolve(__dirname, "..", "dist", "cli.js");
const run = (...args: string[]) => spawnSync("node", [cli, "setup", ...args], { cwd: root, encoding: "utf8", input: '{"approved": true}', timeout: 60_000 });

describe("maestro setup outside Claude Code", () => {
  it("exits 1, writes nothing and says what was looked for and how to force it", () => {
    root = mkdtempSync(join(tmpdir(), "crs-refuse-"));
    const r = run();
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("only Claude Code is supported");
    expect(r.stderr).toContain(".claude/");
    expect(r.stderr).toContain("maestro setup --target claude-code");
    expect(readdirSync(root)).toEqual([]);
  });
});

describe("maestro setup --alias", () => {
  it.each([[["--alias", "Not Valid"]], [["--alias", "a@b.org"]], [["--alias"]], [["--alias", "--target"]]])("refuses %j as usage, writing nothing", (args) => {
    root = mkdtempSync(join(tmpdir(), "crs-refuse-"));
    mkdirSync(join(root, ".claude"));
    const r = run(...args);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("--alias");
    expect(readdirSync(root)).toEqual([".claude"]);
    expect(readdirSync(join(root, ".claude"))).toEqual([]);
  });
});
