import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { MCP_SHELL_BATCH, runScript, scriptFor } from "./helpers-shell-guards";
import { project, syntheticHook } from "./helpers-hooks";

const root = project();
const out = join(root, "command.txt");
const probe = scriptFor(
  syntheticHook("kind: hook\nname: command-probe\nevent: before-shell", '\n## Script\n\n```sh\nprintf \'%s\' "$HOOK_COMMAND" > "$PROJECT_DIR/command.txt"\n```\n'),
);

const batch = (commands: string[], after: Record<string, unknown> = {}) => ({
  session_id: "s",
  tool_name: MCP_SHELL_BATCH,
  tool_input: { commands, ...after },
});

/** What the preamble hands to a fragment: each string still JSON-escaped, joined as a shell sequence. */
const joined = (commands: string[]) => commands.map((c) => JSON.stringify(c).slice(1, -1)).join("; ");

function extracted(event: unknown): string {
  expect(runScript(probe, event, root).status).toBe(0);
  return readFileSync(out, "utf8");
}

describe("every string of commands[] reaches HOOK_COMMAND", () => {
  it.each([
    [["[ -d x ]", "ls"]],
    [["ls ]", "[", "pwd"]],
    [["echo ']' \"]\"", "pwd"]],
    [['echo "a \\"b]\\" c"', "pwd"]],
    [["echo a\\", "echo \\\\", 'echo \\"', "pwd"]],
    [['echo "a","b"', "echo a, b", ",", "pwd"]],
    [["printf 'a\\n'", "ls\npwd\t]", "pwd"]],
    [['echo "commands": ["x"]', "commands", "pwd"]],
    [["", "ação ] é", "pwd"]],
    [["ls"]],
  ])("%j", (commands) => {
    expect(extracted(batch(commands))).toBe(joined(commands));
  });

  it("takes nothing from the fields around the list", () => {
    const event = {
      session_id: 'the "commands": [ field',
      tool_name: MCP_SHELL_BATCH,
      tool_input: { note: '"commands', commands: ["[ -d x ]", "pwd"], queries: ["a]", "b"], label: 'x"]' },
      cwd: "/tmp/[y]",
    };
    expect(extracted(event)).toBe(joined(["[ -d x ]", "pwd"]));
  });

  it("is empty for an empty list followed by another list", () => {
    expect(extracted(batch([], { queries: ["a"] }))).toBe("");
  });

  it("reads a pretty-printed event", () => {
    const input = JSON.stringify(batch(["[ -d x ]", "pwd"]), null, 2);
    expect(spawnSync("bash", [probe], { input, env: { ...process.env, CLAUDE_PROJECT_DIR: root } }).status).toBe(0);
    expect(readFileSync(out, "utf8")).toBe(joined(["[ -d x ]", "pwd"]));
  });

  it.each([
    ["many short commands", Array.from({ length: 5000 }, (_, i) => `echo [${i}] ok`)],
    ["one command full of quotes and backslashes", ['"\\]'.repeat(25_000), "pwd"]],
  ])("stays fast on 100 kB: %s", (_, commands) => {
    expect(JSON.stringify(commands).length).toBeGreaterThan(75_000);
    const r = runScript(probe, batch(commands), root);
    expect(r.status).toBe(0);
    expect(readFileSync(out, "utf8")).toBe(joined(commands));
    expect(r.ms).toBeLessThan(3000);
  });
});

describe("the shell guards see the commands after a bracket", () => {
  it.each([
    ["guard-secrets", "head -n 5 .env"],
    ["guard-destructive", "git reset --hard"],
    ["protect-authorship", ["git commit -m 'x\n\nCo-Authored", "-By: Cla", "ude'"].join("")],
  ])("%s", (hook, command) => {
    expect(runScript(scriptFor(hook), batch(["[ -d x ]", command]), root).status).toBe(2);
  });
});
