import { describe, it, expect } from "vitest";
import { existsSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { installSkills } from "../src/skills/install";
import { runSetup } from "../src/setup/run";
import { detectEnvironment } from "../src/setup/env";
import { readLock, toRecordEntries } from "../src/skills/record";
import { projectWithSkills, fakeExecutor, MATTPOCOCK_SET } from "./skills-fixtures";

/** Prepares a directory whose name the other set would also use. */
function withConflict(): string {
  const root = projectWithSkills();
  const name = MATTPOCOCK_SET[0]!;
  mkdirSync(join(root, ".agents", "skills", name), { recursive: true });
  writeFileSync(join(root, ".agents", "skills", name, "SKILL.md"), "preexisting-content\n");
  return root;
}

describe("two sets compete for the same directory name", () => {
  it("installs the others and skips that one", async () => {
    const root = withConflict();
    const r = await installSkills({ root, source: "mattpocock/skills", execute: fakeExecutor("success", root).fn });
    expect(r.isError).toBe(false);
    expect(r.installed).toEqual(MATTPOCOCK_SET.slice(1));
    for (const name of MATTPOCOCK_SET.slice(1)) expect(existsSync(join(root, ".agents", "skills", name, "SKILL.md"))).toBe(true);
    expect(r.report).toContain(`skipped ${MATTPOCOCK_SET[0]}`);
  });

  it("keeps skipping it on a second run, and reports nothing new installed", async () => {
    const root = withConflict();
    const execute = fakeExecutor("success", root).fn;
    await installSkills({ root, source: "mattpocock/skills", execute });
    const r = await installSkills({ root, source: "mattpocock/skills", execute, previous: toRecordEntries(readLock(root)) });
    expect(r.changed).toBe(false);
    expect(r.report).toContain(`skipped ${MATTPOCOCK_SET[0]}`);
  });

  it("refuses when every name conflicts, without calling the installer", async () => {
    const root = withConflict();
    for (const name of MATTPOCOCK_SET) mkdirSync(join(root, ".agents", "skills", name), { recursive: true });
    const executor = fakeExecutor("success", root);
    const r = await installSkills({ root, source: "mattpocock/skills", execute: executor.fn });
    expect(r.isError).toBe(true);
    expect(r.report).toContain("Nothing was written");
    expect(executor.calls.filter((args) => !args.includes("--list"))).toEqual([]);
  });

  it("names the conflict", async () => {
    const root = withConflict();
    const r = await installSkills({ root, source: "mattpocock/skills", execute: fakeExecutor("success", root).fn });
    expect(r.report).toContain(MATTPOCOCK_SET[0]!);
  });

  it("the existing directory's content remains", async () => {
    const root = withConflict();
    await installSkills({ root, source: "mattpocock/skills", execute: fakeExecutor("success", root).fn });
    const p = join(root, ".agents", "skills", MATTPOCOCK_SET[0]!, "SKILL.md");
    expect(readFileSync(p, "utf8")).toContain("preexisting-content");
  });
});

describe("the plan of a setup with a name clash", () => {
  it("shows the command that runs", () => {
    const root = withConflict();
    const execute = fakeExecutor("success", root);
    const shown: string[][] = [];
    const source = { ask: (_: unknown, commands: { kind: string; args: string[] }[]): boolean => (shown.push(...commands.filter((c) => c.kind === "skills").map((c) => c.args)), true) };

    const r = runSetup({ env: detectEnvironment(root), root, write: true, approval: { source }, skills: { execute: execute.fn, sources: ["mattpocock/skills"] } });

    expect(r.exitCode, r.report).toBe(0);
    const ran = execute.calls.filter((args) => !args.includes("--list"));
    expect(ran).toHaveLength(1);
    expect(shown).toEqual(ran);
    expect(ran[0]).not.toContain("*");
    expect(ran[0]).not.toContain(MATTPOCOCK_SET[0]);
  });
});
