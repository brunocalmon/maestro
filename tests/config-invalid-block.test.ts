import { describe, it, expect } from "vitest";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse, parseDocument } from "yaml";
import { diagnoseAgents } from "../src/agents/diagnose";
import { buildDefaultConfig, SCHEMA_KEYS } from "../src/config/schema";
import { backfillConfigFile } from "../src/config/write";
import { serialize } from "../src/config/yaml";
import { diagnoseMaestroProject } from "../src/doctor/maestro";
import { detectEnvironment } from "../src/setup/env";
import { readRecordFile } from "../src/setup/write";
import { RECORD_PATH } from "../src/setup/record";
import { runSetup } from "../src/setup/run";
import { fixedDecision, project } from "./aprovacao-fixtures";

const CONFIG = ".maestro/config.yaml";

/** Every mapping `SCHEMA_KEYS` walks into. */
const BLOCKS = [
  ...new Set(
    SCHEMA_KEYS.flatMap((key) => {
      const segments = key.split(".");
      return segments.slice(0, -1).map((_, i) => segments.slice(0, i + 1).join("."));
    }),
  ),
];

const SHAPES = [
  ["", "has no value"],
  ["null", "has no value"],
  ["false", "is a single value"],
  ["3", "is a single value"],
  ["text", "is a single value"],
  ['""', "is a single value"],
  ["[]", "is a list"],
  ["[a,b]", "is a list"],
  ["*shared", "is an alias"],
] as const;

/** A complete config with `block` written as `value` and one key of another block removed. */
function broken(block: string, value: string): string {
  const document = parseDocument(serialize(buildDefaultConfig({ platform: () => "linux" })));
  document.setIn(block.split("."), "__INVALID__");
  const other = block.startsWith("language") ? ["system", "gpu"] : ["language", "default"];
  document.deleteIn(other);
  const text = document.toString().replace(" __INVALID__", value ? ` ${value}` : "");
  return `# my own note\nshared: &shared {}\n${text}`;
}

function write(root: string, content: string): void {
  mkdirSync(join(root, ".maestro"), { recursive: true });
  writeFileSync(join(root, CONFIG), content);
}

const read = (root: string) => readFileSync(join(root, CONFIG), "utf8");

const lineOf = (text: string, block: string): string => {
  const key = block.split(".").at(-1)!;
  const indent = "  ".repeat(block.split(".").length - 1);
  return text.split("\n").find((line) => line.startsWith(`${indent}${key}:`))!;
};

const setup = (root: string) =>
  runSetup({
    env: detectEnvironment(root),
    root,
    write: true,
    target: "claude-code",
    previous: readRecordFile(root, RECORD_PATH),
    approval: { source: fixedDecision(true) },
  });

describe("a block of config.yaml that is not a mapping", () => {
  it.each(BLOCKS.flatMap((block) => SHAPES.map(([value, reason]) => [block, value, reason] as const)))(
    "%s written as %j is reported and left as it is, and the rest is completed",
    (block, value, reason) => {
      const root = project();
      const before = broken(block, value);
      write(root, before);

      const invalid = backfillConfigFile(root);

      expect(invalid).toEqual([{ path: block, reason: expect.stringContaining(reason) }]);
      const after = read(root);
      expect(lineOf(after, block)).toBe(lineOf(before, block));
      expect(after).toContain("# my own note");
      const parsed = parse(after) as Record<string, any>;
      expect(block.startsWith("language") ? parsed.system.gpu : parsed.language.default).toBeDefined();
    },
  );

  it.each(BLOCKS)("doctor reports %s with no value, without throwing or writing", (block) => {
    const root = project();
    write(root, broken(block, ""));
    const before = read(root);

    const findings = diagnoseMaestroProject(root);
    diagnoseAgents(root);

    const messages = findings.filter((f) => f.area === "config").map((f) => f.message);
    expect(messages).toEqual([expect.stringContaining(`${CONFIG}: ${block} not completed: has no value`)]);
    expect(read(root)).toBe(before);
  });

  it("setup completes and names the file, the block and the reason, on the first run and on a rerun", () => {
    const root = project();
    write(root, "git:\nagents:\n  executor: false\nmaestro:\n");

    for (const run of [setup(root), setup(root)]) {
      expect(run.exitCode).toBe(0);
      expect(run.report).toContain(`${CONFIG}: git not completed: has no value`);
      expect(run.report).toContain(`${CONFIG}: agents.executor not completed: is a single value`);
      expect(run.report).toContain(`${CONFIG}: maestro not completed: has no value`);
    }
    expect(read(root)).toMatch(/^git:\nagents:\n  executor: false\n/);
    expect(read(root)).toContain("\nmaestro:\n");
    expect((parse(read(root)) as Record<string, any>).agents.antagonist.enabled).toBe(true);
  });

  it.each([
    "git:\n# about the next block\nsystem: {}\n",
    "git: # mine\n# about the next block\nsystem: {}\n",
    "git:\n# one\n# two\n\n# three\nsystem: {}\n",
    "system: {}\ngit:\n# at the end\n",
    "agents:\n    executor:\n    # nested\n    antagonist: {}\n",
  ])("keeps the comments around an empty block where they were: %j", (source) => {
    const root = project();
    write(root, source);

    backfillConfigFile(root);

    const after = read(root);
    const lines = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);
    const start = lines(source).findIndex((l) => /^(git|executor):/.test(l));
    const expected = lines(source).slice(start, start + 2);
    const found = lines(after).indexOf(expected[0]!);
    expect(lines(after).slice(found, found + 2)).toEqual(expected);
    for (const comment of source.match(/#.*/g)!) expect(after.split(comment)).toHaveLength(2);
    expect(parseDocument(after).errors).toEqual([]);
    expect(backfillConfigFile(root)).toHaveLength(1);
    expect(read(root)).toBe(after);
  });

  it("keeps a long value on its one line", () => {
    const root = project();
    const line = `git: ${"word ".repeat(30)}end`;
    write(root, `${line}\n`);

    backfillConfigFile(root);

    expect(read(root).split("\n")[0]).toBe(line);
  });

  it("does not report an alias to a block that already has every key", () => {
    const root = project();
    const complete = parse(serialize(buildDefaultConfig({ platform: () => "linux" }))) as Record<string, any>;
    write(root, `shared: &shared ${JSON.stringify(complete.project)}\nproject: *shared\n`);

    expect(backfillConfigFile(root)).toEqual([]);
    expect(read(root)).toContain("project: *shared\n");
  });
});
