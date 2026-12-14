import { describe, it, expect } from "vitest";
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseDocument } from "yaml";
import { CONFIG, DEFAULT_CONFIG, REPO, folder, repositoryCopy, runIn, snapshot } from "./config-fixtures";

const context = (root: string) => runIn(root, "context");

/** The default config with `project` values written by hand. */
const filled = (values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`${key}: ""`, `${key}: ${value}`), DEFAULT_CONFIG);

const lines = (...all: string[]) => ({ output: all.join("\n"), exitCode: 0 });

describe("context reports a value that drifted", () => {
  it("an empty value the repository has evidence for", () => {
    expect(context(repositoryCopy())).toEqual(
      lines('config drift: project.package_manager is empty; detected "npm" (package-lock.json)', "fix: run maestro config sync"),
    );
  });

  it("a different value", () => {
    const root = folder({ [CONFIG]: filled({ runtime: "Deno" }), "package.json": '{"engines":{"node":">=20"}}' });

    expect(context(root)).toEqual(
      lines('config drift: project.runtime is "Deno"; detected "Node.js" (package.json engines.node)', "fix: edit .maestro/config.yaml"),
    );
  });

  it("says nothing about a key with no evidence", () => {
    const root = folder({ [CONFIG]: filled({ prog_lang: "Rust" }) });

    expect(context(root)).toEqual(lines());
  });

  it("says nothing once the config is synced and complete", () => {
    const root = repositoryCopy();
    runIn(root, "config", "sync");

    expect(context(root)).toEqual(lines());
  });
});

describe("context and config document their usage", () => {
  it.each([
    [["context", "--help"], 0, "usage: maestro context"],
    [["context", "-h"], 0, "usage: maestro context"],
    [["context", "--json"], 2, "usage: maestro context"],
    [["context", "now"], 2, "usage: maestro context"],
    [["config", "--help"], 0, "usage: maestro config sync"],
    [["config", "sync", "--help"], 0, "usage: maestro config sync"],
    [["config"], 2, "usage: maestro config sync"],
    [["config", "show"], 2, "usage: maestro config sync"],
    [["config", "sync", "--force"], 2, "usage: maestro config sync"],
  ])("%j exits %i", (args, exitCode, usage) => {
    const r = runIn(repositoryCopy(), ...args);

    expect(r.exitCode).toBe(exitCode);
    expect(r.output).toContain(usage);
  });

  it("the top level help names both commands", () => {
    const help = runIn(folder(), "--help").output;

    expect(help).toMatch(/^  config sync /m);
    expect(help).toMatch(/^  context /m);
  });
});

const without = (...blocks: string[]) => {
  const document = parseDocument(DEFAULT_CONFIG);
  for (const block of blocks) document.delete(block);
  return document.toString();
};

describe("context reports a config that lacks a block", () => {
  it.each(["agents", "workflow"])("%s", (block) => {
    const root = folder({ [CONFIG]: without(block) });

    expect(context(root)).toEqual(lines(`config drift: .maestro/config.yaml has no ${block} block`, "fix: run maestro setup"));
  });
});

describe("context reports a config it cannot take values from", () => {
  it("unreadable, as the only drift line", () => {
    const root = folder({ [CONFIG]: "project: prog_lang: x\n", "tsconfig.json": "{}" });

    expect(context(root)).toEqual(
      lines(
        "config drift: .maestro/config.yaml cannot be read: invalid YAML: Nested mappings are not allowed in compact mappings at line 1, column 10",
        "fix: edit .maestro/config.yaml",
      ),
    );
  });

  it("a top level that is not a block", () => {
    expect(context(folder({ [CONFIG]: "- a\n" }))).toEqual(
      lines("config drift: .maestro/config.yaml cannot be read: is a list, not a block of keys", "fix: edit .maestro/config.yaml"),
    );
  });

  it.each([
    ["web", "is a single value, not a block of keys"],
    ["[a, b]", "is a list, not a block of keys"],
    ["", "has no value"],
    ["*s", "is an alias, not a block of keys"],
  ])("a project written as %j", (value, reason) => {
    const root = folder({ [CONFIG]: `shared: &s web\nagents: {}\nworkflow: {}\nproject: ${value}\n`, "tsconfig.json": "{}" });

    expect(context(root)).toEqual(lines(`config drift: .maestro/config.yaml: project ${reason}`, "fix: edit .maestro/config.yaml"));
  });

  it("an empty project block as four empty keys", () => {
    const root = folder({
      [CONFIG]: "project: {}\nagents: {}\nworkflow: {}\n",
      "tsconfig.json": "{}",
      "yarn.lock": "",
      "package.json": '{"engines":{"node":"20"},"devDependencies":{"jest":"30"}}',
    });

    expect(context(root)).toEqual(
      lines(
        'config drift: project.prog_lang is empty; detected "TypeScript" (tsconfig.json)',
        'config drift: project.runtime is empty; detected "Node.js" (package.json engines.node)',
        'config drift: project.package_manager is empty; detected "yarn" (yarn.lock)',
        'config drift: project.test_framework is empty; detected "Jest" (package.json jest)',
        "fix: run maestro config sync",
      ),
    );
  });
});

describe("context and a value that refers to itself", () => {
  it("reports it in a drift line and exits 0", () => {
    const root = folder({ [CONFIG]: "agents: {}\nworkflow: {}\nproject:\n  prog_lang: &a [*a]\n", "tsconfig.json": "{}" });

    expect(context(root)).toEqual(
      lines('config drift: project.prog_lang refers to itself; detected "TypeScript" (tsconfig.json)', "fix: edit .maestro/config.yaml"),
    );
  });
});

const EVERY_DRIFT = {
  [CONFIG]: without("agents", "workflow").replace('runtime: ""', "runtime: Deno"),
  "package-lock.json": "{}",
  "package.json": '{"engines":{"node":">=20"}}',
};

describe("context with every kind of drift", () => {
  it("orders the project keys, then agents, then workflow, and joins the fixes", () => {
    expect(context(folder(EVERY_DRIFT))).toEqual(
      lines(
        'config drift: project.runtime is "Deno"; detected "Node.js" (package.json engines.node)',
        'config drift: project.package_manager is empty; detected "npm" (package-lock.json)',
        "config drift: .maestro/config.yaml has no agents block",
        "config drift: .maestro/config.yaml has no workflow block",
        "fix: run maestro config sync; run maestro setup; edit .maestro/config.yaml",
      ),
    );
  });
});

describe("context and a config that is not valid UTF-8", () => {
  it("reports it as a config that cannot be read", () => {
    const root = folder({ [CONFIG]: "", "tsconfig.json": "{}" });
    writeFileSync(join(root, CONFIG), Buffer.from("# configura\u00e7\u00e3o\nproject: {}\n", "latin1"));

    expect(context(root)).toEqual(
      lines("config drift: .maestro/config.yaml cannot be read: is not valid UTF-8", "fix: edit .maestro/config.yaml"),
    );
  });
});

describe("context writes nothing", () => {
  it.each([
    ["with every drift", EVERY_DRIFT],
    ["with an unreadable config", { [CONFIG]: "a: b: c\n" }],
    ["with no config", { "tsconfig.json": "{}" }],
  ])("%s", (_name, files) => {
    const root = folder(files);
    const before = snapshot(root);

    context(root);

    expect(snapshot(root)).toEqual(before);
  });

  it("says nothing about a project that has no config", () => {
    expect(context(folder({ "tsconfig.json": "{}" }))).toEqual(lines());
  });
});

const binary = (root: string, ...args: string[]) =>
  spawnSync("node", [join(REPO, "dist", "cli.js"), ...args], { cwd: root, encoding: "utf8" });

describe("the built binary", () => {
  it("writes zero bytes when there is no drift", () => {
    const root = repositoryCopy();
    expect(binary(root, "config", "sync").status).toBe(0);

    expect(binary(root, "context")).toMatchObject({ status: 0, stdout: "", stderr: "" });
  });

  it("writes the drift lines with a final line break", () => {
    expect(binary(repositoryCopy(), "context")).toMatchObject({
      status: 0,
      stdout: 'config drift: project.package_manager is empty; detected "npm" (package-lock.json)\nfix: run maestro config sync\n',
    });
  });

  it("puts a refusal of config sync on one line of standard error", () => {
    expect(binary(folder(), "config", "sync")).toMatchObject({
      status: 1,
      stdout: "",
      stderr: ".maestro/config.yaml: not found; run maestro setup\n",
    });
  });
});
