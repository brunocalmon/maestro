import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { AI_TRAILER, MCP_SHELL_BATCH, runScript, scriptFor, shellEvent } from "./helpers-shell-guards";
import { project, syntheticHook } from "./helpers-hooks";

const root = project();
const out = join(root, "command.txt");
const probe = scriptFor(
  syntheticHook("kind: hook\nname: command-probe\nevent: before-shell", '\n## Script\n\n```sh\nprintf \'%s\' "$HOOK_COMMAND" > "$PROJECT_DIR/command.txt"\n```\n'),
);

const event = (toolInput: Record<string, unknown>) => ({ session_id: "s", tool_name: MCP_SHELL_BATCH, tool_input: toolInput });

/** One line per command, each still JSON-escaped. */
const lines = (commands: string[]) => commands.map((c) => JSON.stringify(c).slice(1, -1)).join("\n");

function extracted(toolInput: Record<string, unknown>): string {
  expect(runScript(probe, event(toolInput), root).status).toBe(0);
  return readFileSync(out, "utf8");
}

describe("every command of a list of objects reaches HOOK_COMMAND", () => {
  const commands = ["[ -d x ]", 'echo "}{"', "pwd"];

  it.each([
    ["label first", commands.map((command) => ({ label: "l", command }))],
    ["label last", commands.map((command) => ({ command, label: "l" }))],
    ["mixed with strings", [commands[0], { label: "l", command: commands[1] }, commands[2]]],
    ["other fields", commands.map((command) => ({ n: 1, command, cwd: "/x", env: { command: "no" }, args: ["command", "no"] }))],
  ])("%s", (_, list) => {
    expect(extracted({ commands: list, queries: ["q"] })).toBe(lines(commands));
  });

  it.each([
    "command",
    '"command": "rm"',
    'x"}], "command": "no", [{',
    "}]",
    "[{",
    "a\\",
    '"commands": [',
  ])("a label of %j neither hides nor adds a command", (label) => {
    expect(extracted({ commands: commands.map((command) => ({ label, command })) })).toBe(lines(commands));
  });

  it("takes nothing from an object without a command string", () => {
    expect(extracted({ commands: [{ label: "command" }, { command: 5, label: "no" }, { command: "pwd" }] })).toBe("pwd");
  });

  it.each([
    ["command", { command: "top", commands: [{ command: "no" }] }],
    ["command after the list", { commands: [{ command: "no" }], command: "top" }],
    ["shell code", { language: "shell", code: "top", commands: [{ command: "no", code: "no" }] }],
  ])("the top-level %s still wins", (_, input) => {
    expect(extracted(input)).toBe("top");
  });

  it("a language inside the list does not hide top-level code", () => {
    expect(extracted({ code: "top", commands: [{ language: "python" }] })).toBe("top");
  });

  it.each([
    ["many short objects", Array.from({ length: 3000 }, (_, i) => ({ label: `[${i}]`, command: `echo ${i}` }))],
    ["one object full of quotes and backslashes", [{ label: '"}'.repeat(10_000), command: '"\\]'.repeat(20_000) }]],
  ])("stays fast on 100 kB: %s", (_, list) => {
    expect(JSON.stringify(list).length).toBeGreaterThan(100_000);
    const r = runScript(probe, event({ commands: list }), root);
    expect(r.status).toBe(0);
    expect(readFileSync(out, "utf8")).toBe(lines(list.map((o) => o.command)));
    expect(r.ms).toBeLessThan(3000);
  });
});

const commit = "git " + "commit -m x";

/** [guard, batch, expected status]: the status is the strictest of the commands run alone. */
const CASES: [string, string[], 0 | 2][] = [
  ["guard-secrets", ["head -n 5 .env", "ls"], 2],
  ["guard-secrets", ["cat <<EOF\nx\nEOF", "head -n 5 .env"], 2],
  ["guard-secrets", ["cat <<EOF", "head -n 5 .env"], 2],
  ["guard-secrets", ["echo 'open", "head -n 5 .env"], 2],
  ["guard-secrets", ["X=$(", "head -n 5 .env"], 2],
  ["guard-secrets", ["ls \\", "head -n 5 .env"], 2],
  ["guard-secrets", ["printenv", "ls"], 2],
  ["guard-secrets", ["cat <<EOF\nhead -n 5 .env\nEOF", "ls"], 0],
  ["guard-secrets", ["grep -q x .env", "echo .env"], 0],
  ["guard-destructive", ["rm -rf /", "ls"], 2],
  ["guard-destructive", ["git checkout .", "ls"], 2],
  ["guard-destructive", ["ls", "git push -f"], 2],
  ["guard-destructive", ["psql --version", "echo drop table"], 0],
  ["protect-authorship", ["ls", `${commit} -m '${AI_TRAILER}'`], 2],
  ["protect-authorship", [commit, `echo '${AI_TRAILER}'`], 0],
];

describe("each command of a batch is judged as it would be alone", () => {
  it.each(CASES)("%s %j", (hook, commands, status) => {
    const script = scriptFor(hook);
    const alone = commands.map((c) => runScript(script, shellEvent("Bash", c), root).status);
    expect(Math.max(...(alone as number[]))).toBe(status);
    expect(runScript(script, event({ commands }), root).status).toBe(status);
    expect(runScript(script, event({ commands: commands.map((command) => ({ label: "l", command })) }), root).status).toBe(status);
  });
});
