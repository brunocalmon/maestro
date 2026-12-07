import { afterEach, describe, expect, it } from "vitest";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import setup from "./global-setup";

const original = process.env.TMPDIR;
afterEach(() => { process.env.TMPDIR = original; });

const fakeProject = () => {
  const vitestTmp = join(mkdtempSync(join(tmpdir(), "vitest-own-")), "modules");
  mkdirSync(vitestTmp);
  return { vitest: { _tmpDir: vitestTmp } };
};

describe("each test run keeps its temporary files in one directory of its own", () => {
  it("gives every worker the run directory as its temporary directory", () => {
    expect(basename(tmpdir())).toMatch(/^maestro-test-run-/);
  });

  it("creates it inside the TMPDIR already set, and removes it with Vitest's own", () => {
    const parent = mkdtempSync(join(tmpdir(), "parent-"));
    process.env.TMPDIR = parent;
    const project = fakeProject();
    const teardown = setup(project);
    const run = tmpdir();
    expect(dirname(run)).toBe(parent);
    writeFileSync(join(mkdtempSync(join(run, "left-")), "file"), "x");

    teardown();

    expect(existsSync(run)).toBe(false);
    expect(existsSync(project.vitest._tmpDir)).toBe(false);
    expect(process.env.TMPDIR).toBe(parent);
    rmSync(parent, { recursive: true });
  });

  it("removes the run directory even with a read-only directory inside", () => {
    const teardown = setup(fakeProject());
    const run = tmpdir();
    const locked = mkdtempSync(join(run, "locked-"));
    writeFileSync(join(locked, "file"), "x");
    chmodSync(locked, 0o500);

    teardown();

    expect(existsSync(run)).toBe(false);
  });

  it("does not remove the files of another run", () => {
    const parent = mkdtempSync(join(tmpdir(), "parent-"));
    process.env.TMPDIR = parent;
    const first = setup(fakeProject());
    const firstRun = tmpdir();
    process.env.TMPDIR = parent;
    const second = setup(fakeProject());
    const secondRun = tmpdir();
    expect(secondRun).not.toBe(firstRun);

    first();

    expect(existsSync(secondRun)).toBe(true);
    second();
  });

  it("fails loudly if Vitest stops exposing its own temporary directory", () => {
    expect(() => setup({ vitest: {} })).toThrow(/_tmpDir/);
  });
});
