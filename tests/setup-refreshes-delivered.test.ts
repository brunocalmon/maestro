import { afterEach, describe, expect, it } from "vitest";
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { runSetup } from "../src/setup/run";
import { detectEnvironment } from "../src/setup/env";
import { readRecordFile } from "../src/setup/write";
import { RECORD_PATH } from "../src/setup/record";
import { computeChecksum } from "../src/extensions/anchor";
import { diagnoseMaestroProject } from "../src/doctor/maestro";
import { fixedDecision } from "./aprovacao-fixtures";

const SKILL = ".claude/skills/ticket-tdd/SKILL.md";
const RUNBOOK = "how-to/local.md";
const OLD = "# an earlier delivered text\n";

const made: string[] = [];
const blank = (): string => {
  const dir = mkdtempSync(join(tmpdir(), "crs-ref-"));
  made.push(dir);
  return dir;
};
afterEach(() => made.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));

const run = (root: string, full = false) =>
  runSetup({
    env: detectEnvironment(root),
    root,
    write: true,
    ...(full ? {} : { target: "claude-code" as const, previous: readRecordFile(root, RECORD_PATH) }),
    approval: { source: fixedDecision(true) },
  });

const read = (root: string, path: string): string => readFileSync(join(root, path), "utf8");
const put = (root: string, path: string, text: string): void => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
};
const record = (root: string) => readRecordFile(root, RECORD_PATH)!;
/** Puts an older text in place and records it, as an earlier version of the kit would have. */
function age(root: string, path: string): void {
  put(root, path, OLD);
  const r = record(root);
  const templates = [...(r.templates ?? []).filter((t) => t.path !== path), { path, checksum: computeChecksum(OLD) }];
  writeFileSync(join(root, RECORD_PATH), JSON.stringify({ ...r, templates }, null, 2));
}
const findings = (root: string) =>
  diagnoseMaestroProject(root).filter((f) => f.area === "templates" || f.area === "projections" || /projected|diverg/.test(f.message));

describe("setup refreshes a delivered file nobody edited", () => {
  it.each([false, true])("replaces, re-records and reports it (full path: %s)", (full) => {
    const root = blank();
    run(root);
    const shipped = read(root, RUNBOOK);
    age(root, RUNBOOK);
    age(root, SKILL);

    const result = run(root, full);

    expect(read(root, RUNBOOK)).toBe(shipped);
    expect(read(root, SKILL)).not.toBe(OLD);
    expect(result.report).toContain("delivered files refreshed");
    expect(result.report).toContain(RUNBOOK);
    expect(record(root).templates!.find((t) => t.path === RUNBOOK)!.checksum).toBe(computeChecksum(shipped));

    const before = [record(root).templates, record(root).projections];
    expect(run(root, full).report).not.toContain("delivered files");
    expect([record(root).templates, record(root).projections]).toEqual(before);
  });

  it.each([false, true])("leaves an edited and an unrecorded file and reports them every run (full path: %s)", (full) => {
    const root = blank();
    put(root, "how-to/docker.md", "# unrecorded\n");
    run(root);
    put(root, RUNBOOK, "# mine\n");

    for (const result of [run(root, full), run(root, full)]) {
      expect(result.report).toMatch(/delivered files kept[^;]*how-to\/docker\.md/);
      expect(result.report).toMatch(/delivered files kept[^;]*how-to\/local\.md/);
    }
    expect(read(root, RUNBOOK)).toBe("# mine\n");
    expect(read(root, "how-to/docker.md")).toBe("# unrecorded\n");
  });

  it("lists a read-only file as kept and finishes the run", () => {
    const root = blank();
    run(root);
    age(root, RUNBOOK);
    chmodSync(join(root, RUNBOOK), 0o444);

    const result = run(root);

    expect(result.exitCode).toBe(0);
    expect(result.report).toMatch(/delivered files kept[^;]*how-to\/local\.md/);
    expect(read(root, RUNBOOK)).toBe(OLD);
  });

  it("leaves a recorded file behind a symbolic link", () => {
    const root = blank();
    run(root);
    age(root, RUNBOOK);
    put(root, "elsewhere/local.md", OLD);
    rmSync(join(root, RUNBOOK));
    symlinkSync(join(root, "elsewhere/local.md"), join(root, RUNBOOK));

    expect(run(root).report).toMatch(/delivered files kept[^;]*how-to\/local\.md/);
    expect(read(root, "elsewhere/local.md")).toBe(OLD);
    expect(lstatSync(join(root, RUNBOOK)).isSymbolicLink()).toBe(true);
  });

  it.each(["docs", ".claude", "how-to"])("writes no delivered file when %s links outside the project", (linked) => {
    const root = blank();
    const outside = blank();
    symlinkSync(outside, join(root, linked));

    run(root);

    for (const path of ["tickets/_template/INDEX.md", "skills/ticket-tdd/SKILL.md", "local.md"]) {
      expect(existsSync(join(outside, path)), path).toBe(false);
    }
  });

  it("with .agents linking to .claude, refreshes the skill and reports no divergence", () => {
    for (const full of [false, true]) {
      const root = blank();
      mkdirSync(join(root, ".claude"));
      symlinkSync(".claude", join(root, ".agents"));
      run(root);
      age(root, SKILL);

      run(root, full);
      const second = run(root, full);

      expect(read(root, SKILL)).not.toBe(OLD);
      expect(second.report).not.toMatch(/delivered files kept|projected skills kept/);
      expect(second.report).not.toContain("not projected");
      expect(record(root).projections ?? []).toEqual([]);
      expect(findings(root)).toEqual([]);
    }
  });

  it("writes nothing in a skill folder with a separate projection source and lists it as kept", () => {
    const root = blank();
    put(root, ".agents/skills/ticket-tdd/SKILL.md", "# from the source\n");

    for (const result of [run(root), run(root)]) {
      expect(result.report).toMatch(/delivered files kept[^;]*\.claude\/skills\/ticket-tdd/);
    }
    expect(read(root, SKILL)).toBe("# from the source\n");
    expect(record(root).templates!.map((t) => t.path)).not.toContain(SKILL);
  });

  it("installs a skill whose source the projection cannot copy", () => {
    const root = blank();
    put(root, "elsewhere/SKILL.md", "# elsewhere\n");
    mkdirSync(join(root, ".agents/skills"), { recursive: true });
    symlinkSync(join(root, "elsewhere"), join(root, ".agents/skills/ticket-tdd"));

    run(root);

    expect(read(root, SKILL)).toContain("ticket-tdd");
  });
});

describe("the skill projection writes only where the delivery may write", () => {
  const source = (root: string, text: string) => put(root, ".agents/skills/mine/SKILL.md", text);
  const copy = ".claude/skills/mine/SKILL.md";

  it("writes nothing when .claude links outside the project", () => {
    const root = blank();
    const outside = blank();
    symlinkSync(outside, join(root, ".claude"));
    source(root, "# v1\n");

    expect(run(root).report).toContain("not projected (symlink)");
    expect(existsSync(join(outside, "skills/mine"))).toBe(false);
  });

  it("keeps a recorded destination that became a link", () => {
    const root = blank();
    source(root, "# v1\n");
    run(root);
    put(root, "elsewhere/SKILL.md", "# v1\n");
    rmSync(join(root, ".claude/skills/mine"), { recursive: true });
    symlinkSync(join(root, "elsewhere"), join(root, ".claude/skills/mine"));
    source(root, "# v2\n");

    run(root);

    expect(lstatSync(join(root, ".claude/skills/mine")).isSymbolicLink()).toBe(true);
    expect(read(root, copy)).toBe("# v1\n");
    expect(record(root).projections!.map((p) => p.name)).toContain("mine");
  });

  it("adds an absent skill and replaces none when .claude links inside the project", () => {
    const root = blank();
    mkdirSync(join(root, "config"));
    symlinkSync("config", join(root, ".claude"));
    source(root, "# v1\n");
    run(root);
    expect(read(root, copy)).toBe("# v1\n");
    source(root, "# v2\n");

    run(root);

    expect(read(root, copy)).toBe("# v1\n");
  });
});

describe("old docs layout", () => {
  it("leaves a recorded and unedited ticket template and does not list it", () => {
    const root = blank();
    run(root);
    const template = "docs/tickets/_template/INDEX.md";
    age(root, template);
    put(root, "docs/T-1/INDEX.md", "# T-1\n");

    const result = run(root);

    expect(read(root, template)).toBe(OLD);
    expect(result.report).not.toContain(template);
  });
});
