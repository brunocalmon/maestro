import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { isDelivered } from "../src/agents/delivered";
import { runSetup } from "../src/setup/run";
import { detectEnvironment } from "../src/setup/env";
import { readRecordFile } from "../src/setup/write";
import { RECORD_PATH } from "../src/setup/record";
import { fixedDecision, project } from "./aprovacao-fixtures";

const ROOT = resolve(__dirname, "..");
const SEEDED = ".maestro/subagents/maestro";
const BEHAVIOR = `${SEEDED}/behavior.md`;
const DESCRIPTION = `${SEEDED}/description.md`;
const GENERATED = ".claude/agents/maestro.md";

const fixture = (name: string) => readFileSync(join(__dirname, "fixtures", name), "utf8");
const current = (file: string) => readFileSync(join(ROOT, "resources", "agents", "maestro", file), "utf8");
const OLD_BEHAVIOR = fixture("maestro-behavior-first-delivery.md");
const OLD_DESCRIPTION = fixture("maestro-description-first-delivery.md");

const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");
const write = (root: string, path: string, text: string) => writeFileSync(join(root, path), text);
const sha = (text: string) => createHash("sha256").update(text).digest("hex");

function setup(root: string) {
  return runSetup({
    env: detectEnvironment(root),
    root,
    write: true,
    target: "claude-code",
    previous: readRecordFile(root, RECORD_PATH),
    approval: { source: fixedDecision(true) },
  });
}

/** What a setup of the first delivery left: its seeded texts, and a definition generated from them and recorded. */
function oldProject(): string {
  const root = project();
  setup(root);
  write(root, BEHAVIOR, OLD_BEHAVIOR);
  write(root, DESCRIPTION, OLD_DESCRIPTION);
  const definition = read(root, GENERATED).replace(current("behavior.md"), () => OLD_BEHAVIOR);
  write(root, GENERATED, definition);
  const record = JSON.parse(read(root, RECORD_PATH));
  record.agents.find((a: { name: string }) => a.name === "maestro").checksum = sha(definition);
  write(root, RECORD_PATH, JSON.stringify(record, null, 2));
  return root;
}

describe("setup refreshes a seeded agent text that was never edited", () => {
  it("replaces an earlier delivered text, reports it and regenerates the definition", () => {
    const root = oldProject();

    const { report } = setup(root);

    expect(read(root, BEHAVIOR)).toBe(current("behavior.md"));
    expect(read(root, DESCRIPTION)).toBe(current("description.md"));
    expect(report).toContain(`${BEHAVIOR} refreshed`);
    expect(report).toContain(`${DESCRIPTION} refreshed`);
    expect(read(root, GENERATED)).toContain(current("behavior.md"));
    expect(report).toContain("projected agents updated: maestro");
  });

  it("changes nothing on a second run", () => {
    const root = oldProject();
    setup(root);
    const before = [BEHAVIOR, DESCRIPTION, GENERATED].map((p) => read(root, p));

    const { report } = setup(root);

    expect([BEHAVIOR, DESCRIPTION, GENERATED].map((p) => read(root, p))).toEqual(before);
    expect(report).not.toContain("refreshed");
    expect(report).not.toContain("it differs");
  });

  it("keeps an edited text and reports that it differs", () => {
    const root = project();
    setup(root);
    write(root, BEHAVIOR, `${OLD_BEHAVIOR}\nmy own rule\n`);

    const { report } = setup(root);

    expect(read(root, BEHAVIOR)).toBe(`${OLD_BEHAVIOR}\nmy own rule\n`);
    expect(report).toContain(`${BEHAVIOR} kept: it differs from the delivered text`);
  });

  it("does not replace an edited generated definition when the text is refreshed", () => {
    const root = oldProject();
    write(root, GENERATED, "my own definition\n");

    const { report } = setup(root);

    expect(read(root, BEHAVIOR)).toBe(current("behavior.md"));
    expect(read(root, GENERATED)).toBe("my own definition\n");
    expect(report).toContain(`${GENERATED} kept as it is`);
  });

  it("never writes through a symlinked file or folder", () => {
    const outside = mkdtempSync(join(tmpdir(), "crs-foreign-"));
    writeFileSync(join(outside, "behavior.md"), OLD_BEHAVIOR);
    const linkedFile = project();
    setup(linkedFile);
    rmSync(join(linkedFile, BEHAVIOR));
    symlinkSync(join(outside, "behavior.md"), join(linkedFile, BEHAVIOR));
    const linkedFolder = project();
    mkdirSync(join(linkedFolder, ".maestro", "subagents"), { recursive: true });
    symlinkSync(outside, join(linkedFolder, SEEDED), "dir");

    setup(linkedFile);
    setup(linkedFolder);

    expect(readFileSync(join(outside, "behavior.md"), "utf8")).toBe(OLD_BEHAVIOR);
    expect(lstatSync(join(linkedFile, BEHAVIOR)).isSymbolicLink()).toBe(true);
  });
});

const git = (...args: string[]) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 24 });
/** A shallow clone (the CI checkout) has no earlier version to compare with. */
const shallow = git("rev-parse", "--is-shallow-repository").trim() === "true";

describe("every delivered version of an agent text is known", () => {
  it.skipIf(shallow)("lists each version in the history of resources/agents/", () => {
    const versions = git("log", "--format=", "--raw", "--no-abbrev", "--no-renames", "--", "resources/agents")
      .split("\n")
      .filter(Boolean)
      .map((line) => ({ blob: line.split(/\s+/)[3]!, path: line.split("\t")[1]! }))
      .filter(({ blob }) => !/^0+$/.test(blob));
    expect(versions.length).toBeGreaterThan(0);

    const unknown = versions.filter(({ blob, path }) => {
      const agentFile = path.slice("resources/agents/".length);
      const text = git("cat-file", "blob", blob);
      const now = readdirSync(join(ROOT, "resources", "agents"), { recursive: true }).includes(agentFile)
        ? readFileSync(join(ROOT, path), "utf8")
        : null;
      return text !== now && !isDelivered(agentFile, text);
    });
    expect(unknown).toEqual([]);
  });
});
