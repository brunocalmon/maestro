import { describe, it, expect } from "vitest";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { backfillConfigFile, describeInvalidBlock, diagnoseConfigFile } from "../src/config/write";
import { detectEnvironment } from "../src/setup/env";
import { runSetup } from "../src/setup/run";
import { fixedDecision } from "./aprovacao-fixtures";
import { CONFIG, DEFAULT_CONFIG, REPO, config, folder, repositoryCopy, runIn } from "./config-fixtures";
import { git, makeTaskRepo } from "./task-fixtures";
import { ID, ticket } from "./ticket-fixtures";

const sync = (root: string) => runIn(root, "config", "sync");
const project = (root: string) => (parse(config(root)) as { project: Record<string, unknown> }).project;

/** A project with the default config and the given evidence files. */
const withEvidence = (files: Record<string, string>) => folder({ [CONFIG]: DEFAULT_CONFIG, ...files });
const manifest = (value: object) => ({ "package.json": JSON.stringify(value) });

const ROWS: [string, Record<string, string>, string, string, string][] = [
  ["tsconfig.json", { "tsconfig.json": "{}" }, "prog_lang", "TypeScript", "tsconfig.json"],
  ["tsconfig.json before the dependency", { "tsconfig.json": "{}", ...manifest({ devDependencies: { typescript: "7" } }) }, "prog_lang", "TypeScript", "tsconfig.json"],
  ["the typescript dependency", manifest({ devDependencies: { typescript: "7" } }), "prog_lang", "TypeScript", "package.json typescript"],
  ["engines.node", manifest({ engines: { node: ">=20" }, devDependencies: { "@types/node": "26" } }), "runtime", "Node.js", "package.json engines.node"],
  ["@types/node", manifest({ devDependencies: { "@types/node": "26" } }), "runtime", "Node.js", "package.json @types/node"],
  ["packageManager over a lock file", { ...manifest({ packageManager: "pnpm@9.1.0" }), "yarn.lock": "" }, "package_manager", "pnpm", "package.json packageManager"],
  ["an unknown packageManager", { ...manifest({ packageManager: "deno@2" }), "yarn.lock": "" }, "package_manager", "yarn", "yarn.lock"],
  ["package-lock.json", { "package-lock.json": "{}" }, "package_manager", "npm", "package-lock.json"],
  ["npm-shrinkwrap.json", { "npm-shrinkwrap.json": "{}" }, "package_manager", "npm", "npm-shrinkwrap.json"],
  ["pnpm-lock.yaml", { "pnpm-lock.yaml": "" }, "package_manager", "pnpm", "pnpm-lock.yaml"],
  ["yarn.lock", { "yarn.lock": "" }, "package_manager", "yarn", "yarn.lock"],
  ["bun.lock", { "bun.lock": "" }, "package_manager", "bun", "bun.lock"],
  ["bun.lockb", { "bun.lockb": "" }, "package_manager", "bun", "bun.lockb"],
  ["two npm lock files", { "package-lock.json": "{}", "npm-shrinkwrap.json": "{}" }, "package_manager", "npm", "package-lock.json"],
  ["two bun lock files", { "bun.lock": "", "bun.lockb": "" }, "package_manager", "bun", "bun.lock"],
  ["vitest", manifest({ devDependencies: { vitest: "5" } }), "test_framework", "Vitest", "package.json vitest"],
  ["jest", manifest({ dependencies: { jest: "30" } }), "test_framework", "Jest", "package.json jest"],
  ["mocha", manifest({ devDependencies: { mocha: "11" } }), "test_framework", "Mocha", "package.json mocha"],
  ["a lock file beside an invalid package.json", { "package.json": "{", "yarn.lock": "" }, "package_manager", "yarn", "yarn.lock"],
  ["tsconfig.json beside a package.json that is a list", { "package.json": "[]", "tsconfig.json": "{}" }, "prog_lang", "TypeScript", "tsconfig.json"],
];

describe("config sync fills an empty value from evidence", () => {
  it.each(ROWS)("%s", (_name, files, key, value, source) => {
    const root = withEvidence(files);

    const r = sync(root);

    expect(r.exitCode).toBe(0);
    expect(project(root)[key]).toBe(value);
    expect(r.output.split("\n")).toContain(`project.${key}: set "${value}" (${source})`);
  });

  it("prints the set lines in the order of the table, then the count", () => {
    const root = withEvidence({
      "tsconfig.json": "{}",
      "yarn.lock": "",
      ...manifest({ engines: { node: ">=20" }, devDependencies: { vitest: "5" } }),
    });

    expect(sync(root)).toEqual({
      output: [
        'project.prog_lang: set "TypeScript" (tsconfig.json)',
        'project.runtime: set "Node.js" (package.json engines.node)',
        'project.package_manager: set "yarn" (yarn.lock)',
        'project.test_framework: set "Vitest" (package.json vitest)',
        ".maestro/config.yaml: 4 value(s) written",
      ].join("\n"),
      exitCode: 0,
    });
  });

  it("fills the one empty value of this repository's config", () => {
    const root = repositoryCopy();
    const before = config(root);

    const r = sync(root);

    expect(r).toEqual({
      output: 'project.package_manager: set "npm" (package-lock.json)\n.maestro/config.yaml: 1 value(s) written',
      exitCode: 0,
    });
    expect(config(root)).toBe(before.replace('package_manager: ""', 'package_manager: "npm"'));
  });

  it.each([
    ["absent", ""],
    ["null", "project:\n  prog_lang: null\n"],
    ["with no value", "project:\n  prog_lang:\n"],
    ["an empty block", "project: {}\n"],
    ["a text of no characters", 'project:\n  prog_lang: ""\n'],
  ])("takes a key that is %s as empty", (_name, text) => {
    const root = folder({ [CONFIG]: `language:\n  default: en_US\n${text}`, "tsconfig.json": "{}" });

    expect(sync(root).exitCode).toBe(0);
    expect(project(root).prog_lang).toBe("TypeScript");
  });

  it("adds only the detected keys when there is no project block", () => {
    const root = folder({ [CONFIG]: "language:\n  default: en_US\n", "tsconfig.json": "{}" });

    sync(root);

    expect(project(root)).toEqual({ prog_lang: "TypeScript" });
  });
});

const EMPTY: [string, Record<string, string>, string][] = [
  ["neither tsconfig.json nor typescript", manifest({ dependencies: {} }), "prog_lang"],
  ["neither engines.node nor @types/node", manifest({ engines: { node: "" } }), "runtime"],
  ["no packageManager and no lock file", manifest({ packageManager: "deno@2" }), "package_manager"],
  ["lock files of two managers", { "package-lock.json": "{}", "yarn.lock": "" }, "package_manager"],
  ["no test framework", manifest({ devDependencies: { ava: "1" } }), "test_framework"],
  ["two test frameworks", manifest({ devDependencies: { vitest: "5", jest: "30" } }), "test_framework"],
  ["a package.json that is not JSON", { "package.json": "{" }, "runtime"],
  ["a package.json that is not an object", { "package.json": "null" }, "test_framework"],
  ["evidence only in a subfolder", { "app/tsconfig.json": "{}" }, "prog_lang"],
];

describe("config sync leaves a value empty without evidence", () => {
  it.each(EMPTY)("%s", (_name, files, key) => {
    const root = withEvidence(files);

    expect(sync(root).exitCode).toBe(0);
    expect(project(root)[key]).toBe("");
  });
});

/** A complete config, edited by hand: comments everywhere and a filled value. */
const EDITED = `# my own header
language:
  default: en_US # reply language
  exceptions: []
# about the project
project: # inline on the block
  # about the language
  prog_lang: "" # empty for now
  runtime: Deno # we moved
  package_manager:
  # about the framework
  framework: ""
  test_framework: nodejs
  documentation_style: wiki
# trailing comment
`;

const EVIDENCE = {
  "tsconfig.json": "{}",
  "package-lock.json": "{}",
  ...manifest({ engines: { node: ">=20" }, devDependencies: { vitest: "5" } }),
};

describe("config sync keeps what was written by hand", () => {
  it("leaves a filled value, reports the difference and keeps every comment", () => {
    const root = folder({ [CONFIG]: EDITED, ...EVIDENCE });

    const r = sync(root);

    expect(r).toEqual({
      output: [
        'project.prog_lang: set "TypeScript" (tsconfig.json)',
        'project.runtime: kept "Deno"; detected "Node.js" (package.json engines.node)',
        'project.package_manager: set "npm" (package-lock.json)',
        'project.test_framework: kept "nodejs"; detected "Vitest" (package.json vitest)',
        ".maestro/config.yaml: 2 value(s) written",
      ].join("\n"),
      exitCode: 0,
    });
    expect(project(root)).toMatchObject({ prog_lang: "TypeScript", runtime: "Deno", package_manager: "npm", test_framework: "nodejs" });
    for (const comment of EDITED.match(/#.*/g)!) expect(config(root).split(comment)).toHaveLength(2);
  });

  it("prints a filled value that is not a string as JSON, and writes nothing", () => {
    const text = "project:\n  prog_lang: [TypeScript]\n";
    const root = folder({ [CONFIG]: text, "tsconfig.json": "{}" });

    expect(sync(root).output).toContain('project.prog_lang: kept ["TypeScript"]; detected "TypeScript" (tsconfig.json)');
    expect(config(root)).toBe(text);
  });
});

describe("a second config sync changes nothing", () => {
  it("leaves the file byte for byte and prints only nothing to change", () => {
    const root = repositoryCopy();
    sync(root);
    const first = config(root);

    expect(sync(root)).toEqual({ output: ".maestro/config.yaml: nothing to change", exitCode: 0 });
    expect(config(root)).toBe(first);
  });
});

const NOT_WRITTEN: [string, string, string][] = [
  [
    "invalid YAML",
    "language:\n  default: en_US\nproject: prog_lang: x\n",
    ".maestro/config.yaml: not read: invalid YAML: Nested mappings are not allowed in compact mappings at line 3, column 10",
  ],
  ["a file that is a list", "- a\n", ".maestro/config.yaml: not read: is a list, not a block of keys"],
  ["a project that is a text", "project: web\n", ".maestro/config.yaml: project not completed: is a single value, not a block of keys"],
  ["a project that is a list", "project: [a, b]\n", ".maestro/config.yaml: project not completed: is a list, not a block of keys"],
  ["a project with no value", "project: # later\n", ".maestro/config.yaml: project not completed: has no value"],
  ["a project that is a set", "project: !!set {}\n", ".maestro/config.yaml: not read: project is a !!set, not a block of keys"],
];

describe("config sync does not write a config it cannot complete", () => {
  it.each(NOT_WRITTEN)("%s", (_name, text, line) => {
    const root = folder({ [CONFIG]: text, "tsconfig.json": "{}" });

    expect(sync(root)).toEqual({ output: line, exitCode: 1 });
    expect(config(root)).toBe(text);
  });

  it("creates no file when there is no config", () => {
    const root = folder({ "tsconfig.json": "{}" });

    expect(sync(root)).toEqual({ output: ".maestro/config.yaml: not found; run maestro setup", exitCode: 1 });
    expect(existsSync(join(root, ".maestro"))).toBe(false);
  });

  it.skipIf(process.getuid?.() === 0)("says in one line that a read-only file was not written", () => {
    const root = withEvidence({ "tsconfig.json": "{}" });
    chmodSync(join(root, CONFIG), 0o400);

    const r = sync(root);

    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^\.maestro\/config\.yaml: not written: EACCES[^\n]*$/);
    expect(config(root)).toBe(DEFAULT_CONFIG);
  });

  it("says that a link to a missing file was not read, and does not create the target", () => {
    const root = folder({ ".maestro/other": "" });
    symlinkSync("missing.yaml", join(root, CONFIG));

    expect(sync(root)).toEqual({
      output: ".maestro/config.yaml: not read: is a symbolic link to a file that does not exist",
      exitCode: 1,
    });
    expect(existsSync(join(root, ".maestro", "missing.yaml"))).toBe(false);
  });
});

describe("config sync and unusual YAML", () => {
  it.each(["# mine\n~\n", "# mine\nnull # and this\n", "# mine\n", ""])("fills a file with no content and keeps its comments: %j", (text) => {
    const root = folder({ [CONFIG]: text, "tsconfig.json": "{}" });

    const r = sync(root);

    expect(r.exitCode).toBe(0);
    expect(parse(config(root))).toEqual({ project: { prog_lang: "TypeScript" } });
    for (const comment of text.match(/#.*/g) ?? []) expect(config(root)).toContain(comment);
    expect(sync(root).output).toBe(".maestro/config.yaml: nothing to change");
  });

  it("leaves a file with no content as it is when nothing is detected", () => {
    const root = folder({ [CONFIG]: "# mine\n~\n" });

    expect(sync(root)).toEqual({ output: ".maestro/config.yaml: nothing to change", exitCode: 0 });
    expect(config(root)).toBe("# mine\n~\n");
  });

  const unchanged = (text: string, line: string) => {
    const root = folder({ [CONFIG]: text, "tsconfig.json": "{}" });

    expect(sync(root)).toEqual({ output: line, exitCode: 1 });
    expect(config(root)).toBe(text);
  };

  it.each([
    ["an empty block", "shared: &s {}\nproject: *s\n"],
    ["a block with keys", "shared: &s\n  framework: x\nproject: *s\n"],
  ])("does not write through a project that is an alias of %s", (_name, text) => {
    unchanged(text, ".maestro/config.yaml: project not completed: is an alias, not a block of keys");
  });

  it("does not write through a project that is an alias of a text", () => {
    unchanged("shared: &s web\nproject: *s\n", ".maestro/config.yaml: project not completed: is an alias, not a block of keys");
  });

  it("only reports on a project alias that needs no value", () => {
    const text = "shared: &s\n  prog_lang: TypeScript\nproject: *s\n";
    const root = folder({ [CONFIG]: text, "tsconfig.json": "{}" });

    expect(sync(root)).toEqual({ output: ".maestro/config.yaml: nothing to change", exitCode: 0 });
    expect(config(root)).toBe(text);
  });

  it.each([
    ["an anchored empty value", 'project:\n  prog_lang: &e ""\n  framework: *e\n'],
    ["an anchored project block", "project: &p\n  framework: x\ncopy: *p\n"],
  ])("does not let a value reach another key through %s", (_name, text) => {
    unchanged(text, ".maestro/config.yaml: not written: an anchor would carry a value to another key");
  });

  it("fills a key that is an alias without changing the anchored one", () => {
    const root = folder({ [CONFIG]: 'project:\n  framework: &e ""\n  prog_lang: *e\n', "tsconfig.json": "{}" });

    expect(sync(root).exitCode).toBe(0);
    expect(project(root)).toEqual({ framework: "", prog_lang: "TypeScript" });
  });

  it("adds a project block as a block when the file has an !!omap", () => {
    const root = folder({ [CONFIG]: "order: !!omap\n  - a: 1\n", "tsconfig.json": "{}" });

    expect(sync(root).exitCode).toBe(0);
    expect(config(root)).toContain("project:\n  prog_lang: TypeScript\n");
  });
});

describe("config sync never drops a comment", () => {
  it.each([
    ["on the line of an alias", 'x: &e ""\nproject:\n  prog_lang: *e # keep me\n'],
    ["before an alias", 'x: &e ""\nproject:\n  prog_lang:\n    # keep me\n    *e\n'],
  ])("%s", (_name, text) => {
    const root = folder({ [CONFIG]: text, "tsconfig.json": "{}" });

    expect(sync(root)).toEqual({ output: ".maestro/config.yaml: not written: a comment would be lost", exitCode: 1 });
    expect(config(root)).toBe(text);
  });
});

describe("config sync and a value it cannot use", () => {
  it("says in one line that a value refers to itself", () => {
    const text = "project:\n  prog_lang: &a [*a]\n";
    const root = folder({ [CONFIG]: text, "tsconfig.json": "{}", "yarn.lock": "" });

    expect(sync(root)).toEqual({ output: ".maestro/config.yaml: not written: project.prog_lang refers to itself", exitCode: 1 });
    expect(config(root)).toBe(text);
  });

  it("keeps a false value, which is filled", () => {
    const text = "project:\n  prog_lang: false\n";
    const root = folder({ [CONFIG]: text, "tsconfig.json": "{}" });

    expect(sync(root)).toEqual({
      output: 'project.prog_lang: kept false; detected "TypeScript" (tsconfig.json)\n.maestro/config.yaml: nothing to change',
      exitCode: 0,
    });
    expect(config(root)).toBe(text);
  });

  it("does not speak of an anchor when there is none", () => {
    const text = 'project:\n  prog_lang: !!null ""\n';
    const root = folder({ [CONFIG]: text, "tsconfig.json": "{}" });

    expect(sync(root)).toEqual({ output: ".maestro/config.yaml: not written: a value would not be read back as written", exitCode: 1 });
    expect(config(root)).toBe(text);
  });
});

/** A config longer than the 1024 bytes `ulimit -f 1` lets a process write. */
const LONG = `${DEFAULT_CONFIG}# ${"long ".repeat(300)}\n`;

describe("config sync saves the whole file or nothing", () => {
  it("leaves the file as it was, and no temporary file, when the save fails", () => {
    const root = folder({ [CONFIG]: LONG, "tsconfig.json": "{}" });

    const r = spawnSync("bash", ["-c", `trap '' XFSZ; ulimit -f 1; exec node "$0" config sync`, join(REPO, "dist", "cli.js")], {
      cwd: root,
      encoding: "utf8",
    });

    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/^\.maestro\/config\.yaml: not written: EFBIG[^\n]*\n$/);
    expect(config(root)).toBe(LONG);
    expect(readdirSync(join(root, ".maestro"))).toEqual(["config.yaml"]);
  });

  it("writes through a symbolic link and keeps the mode of the target", () => {
    const root = folder({ "shared/real.yaml": DEFAULT_CONFIG, ".maestro/other": "", "tsconfig.json": "{}" });
    chmodSync(join(root, "shared", "real.yaml"), 0o666);
    symlinkSync("../shared/real.yaml", join(root, CONFIG));

    expect(sync(root).exitCode).toBe(0);
    expect(lstatSync(join(root, CONFIG)).isSymbolicLink()).toBe(true);
    expect(statSync(join(root, "shared", "real.yaml")).mode & 0o777).toBe(0o666);
    expect(project(root).prog_lang).toBe("TypeScript");
    expect(readdirSync(join(root, "shared"))).toEqual(["real.yaml"]);
  });
});

/** A sync of `text` that fills `prog_lang`, its only empty value. */
const synced = (text: string) => {
  const root = folder({ [CONFIG]: text, "tsconfig.json": "{}" });
  return { r: sync(root), written: config(root) };
};
const filled = (text: string) => text.replace('prog_lang: ""', 'prog_lang: "TypeScript"');

const EMPTY_LANG = 'project:\n  prog_lang: ""\n';

describe("config sync keeps the text of every value it does not write", () => {
  it("keeps a large integer, a long decimal and a timestamp", () => {
    const text = `# ids
project:
  prog_lang: ""
  framework: 9007199254740993
channel_id: 1234567890123456789 # chat
ratio: 0.12345678901234567890
at: !!timestamp 2001-01-01T10:00:00.123456Z
`;

    const { r, written } = synced(text);

    expect(r.exitCode).toBe(0);
    expect(written).toBe(filled(text));
  });

  it.each([
    ["numbers in a map", "a: 007\nb: +5\nc: 0x1F\nd: 0o017\ne: 1e3\nf: 6.02E+23\ng: .NaN\nh: +.inf\ni: 1.50\n"],
    ["numbers in lists", "a:\n  - 007\n  - +5\n  - 9007199254740993\nb: [ 0x1F, 1e3, 0.10000000000000000001 ]\n"],
    ["tagged values", "a: !!int 0b11\nb: !!str 007\nc: !!float 1\n"],
    ["keys", "007: a\n0x1F: b\n9007199254740993: c\n"],
    ["quoted strings", 'a: "\\x41\\u00e9\\t"\nb: \'it\'\'s\'\nc: "007"\n'],
    ["a long line", `a: ${"word ".repeat(30)}end\nb: "${"word ".repeat(30)}"\n`],
    ["wrapped plain and quoted strings", 'a: one two\n  three\nb: "four\n  five"\n'],
    ["a folded block string", "a: >\n  one two\n  three\n\n  four\nb: >-\n  five\n  six\n"],
    ["literal block strings", "a: |\n  x\n    y\nb:\n  - |-\n    z\nc: |+\n  w\n\n"],
  ])("%s", (_name, rest) => {
    const text = `${EMPTY_LANG}${rest}`;

    const { r, written } = synced(text);

    expect(r.exitCode).toBe(0);
    expect(written).toBe(filled(text));
  });

  it.each([
    ["four spaces", 'project:\n    prog_lang: ""\nx:\n    a: >\n        one\n          two\n        three\n'],
    ["a list that is not indented", 'project:\n  prog_lang: ""\nx:\n- a: >\n    one\n    two\n  b: 007\n'],
  ])("keeps a block string when the layout changes: %s", (_name, text) => {
    const { r, written } = synced(text);

    expect(r.exitCode).toBe(0);
    expect(parse(written).x).toEqual(parse(text).x);
    const lines = (of: string) => of.split("\n").map((line) => line.replace(/^[ -]+/, ""));
    expect(lines(written)).toEqual(lines(filled(text)));
  });

  it("keeps a wrapped string that moves up to the line of its key", () => {
    const { r, written } = synced(`${EMPTY_LANG}c:\n  one\n  two\n`);

    expect(r.exitCode).toBe(0);
    expect(written).toBe('project:\n  prog_lang: "TypeScript"\nc: one\n  two\n');
  });

  it("writes LF line endings and keeps the values of a CRLF file", () => {
    const text = `${EMPTY_LANG}a: 007\nb: >\n  one\n  two\n`;

    const { r, written } = synced(text.replaceAll("\n", "\r\n"));

    expect(r.exitCode).toBe(0);
    expect(written).toBe(filled(text));
  });
});

/** A config saved as Latin-1: `0xE7 0xE3` in a comment, `0xE9` in a value, `prog_lang` empty. */
const LATIN1 = Buffer.from('# configuração\nproject:\n  prog_lang: ""\n  framework: Exprés\n', "latin1");
const NOT_UTF8 = ".maestro/config.yaml: not read: is not valid UTF-8";

const latin1 = () => {
  const root = folder({ [CONFIG]: "", "tsconfig.json": "{}" });
  writeFileSync(join(root, CONFIG), LATIN1);
  return root;
};
const bytes = (root: string) => readFileSync(join(root, CONFIG));

describe("a config that is not valid UTF-8", () => {
  it("is not written by config sync, which says why in one line and exits 1", () => {
    const root = latin1();

    const r = sync(root);

    expect(bytes(root)).toEqual(LATIN1);
    expect(r).toEqual({ output: NOT_UTF8, exitCode: 1 });
  });

  it("is not written by the backfill of setup, which reports the whole file", () => {
    const root = latin1();

    const invalid = backfillConfigFile(root);

    expect(bytes(root)).toEqual(LATIN1);
    expect(invalid.map(describeInvalidBlock)).toEqual([NOT_UTF8]);
    expect(diagnoseConfigFile(root)).toEqual(invalid);
  });
});

describe("a command that does not write reads a config that is not valid UTF-8", () => {
  const MOVED = Buffer.from("# configuração\nworkflow:\n  docs:\n    root: documentation\n    adr: documentation/adr\n", "latin1");

  /** A real clone whose docs live under `documentation/`, as its Latin-1 config says. */
  const moved = () => {
    const repo = makeTaskRepo();
    const root = repo.project;
    mkdirSync(join(root, ".maestro"));
    writeFileSync(join(root, CONFIG), MOVED);
    mkdirSync(join(root, ".claude"));
    writeFileSync(join(root, ".claude", "settings.json"), "{}\n");
    cpSync(join(REPO, "resources", "templates"), join(root, "documentation", "tickets", "_template"), { recursive: true });
    git(root, "add", ".");
    git(root, "commit", "-m", "project");
    return root;
  };
  const untouched = (root: string) => {
    expect(existsSync(join(root, "docs"))).toBe(false);
    expect(bytes(root)).toEqual(MOVED);
  };
  const init = (root: string) => ticket(root, "init", "--ticket", ID, "--mode", "full");

  it("ticket init creates the ticket under the root of the config", () => {
    const root = moved();

    const r = init(root);

    expect(r.exitCode, r.output).toBe(0);
    expect(existsSync(join(root, "documentation", "tickets", ID, "INDEX.md"))).toBe(true);
    untouched(root);
  });

  it("ticket check checks the folder under the root of the config", () => {
    const root = moved();
    init(root);

    const r = ticket(root, "check", "--ticket", ID);

    expect(r.output).not.toContain("does not exist");
    expect(r.output).toMatch(/^OK T1 /m);
    untouched(root);
  });

  it("setup makes the docs tree under the root of the config only", () => {
    const root = moved();

    const r = runSetup({ env: detectEnvironment(root), root, write: true, approval: { source: fixedDecision(true) } });

    expect(r.report).toContain(NOT_UTF8);
    expect(existsSync(join(root, "documentation", "adr"))).toBe(true);
    untouched(root);
  });
});

describe("a config with accented UTF-8 text", () => {
  const text = '# configuração �\nproject:\n  prog_lang: ""\n  framework: Exprés\n';

  it.each([
    ["without a byte order mark", ""],
    ["with a byte order mark", "﻿"],
  ])("is written %s", (_name, mark) => {
    const { r, written } = synced(`${mark}${text}`);

    expect(r.exitCode).toBe(0);
    expect(written).toBe(filled(text));
  });
});
