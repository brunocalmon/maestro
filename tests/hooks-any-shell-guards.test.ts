import { describe, it, expect } from "vitest";
import { runSetup } from "../src/setup/run";
import { claudeEnv, project, readSettings, entriesFor } from "./helpers-hooks";
import { scriptFor, runScript, shellEvent, MCP_SHELL, MCP_SHELL_BATCH, TERMINAL, PLAYWRIGHT_CODE, AI_TRAILER } from "./helpers-shell-guards";

const TOOLS_REGEX = "Bash|mcp__.*(execute|run_in_terminal|shell).*";

describe("comando destrutivo via ferramenta MCP de shell é bloqueado", () => {
  it("mesmo veredito e mensagem do Bash", () => {
    const root = project();
    const script = scriptFor("guard-destructive");
    const viaBash = runScript(script, shellEvent("Bash", "rm -rf /"), root);
    const viaCtx = runScript(script, shellEvent(MCP_SHELL, "rm -rf /"), root);
    expect(viaBash.status).toBe(2);
    expect(viaCtx.status).toBe(2);
    expect(viaCtx.stderr.trim()).toBe(viaBash.stderr.trim());
  });
});

describe("trailer de IA via run_in_terminal é bloqueado", () => {
  it("git commit com trailer de agente pelo terminal MCP", () => {
    const root = project();
    const script = scriptFor("protect-authorship");
    const command = `git ${"com" + "mit"} -m x -m '${AI_TRAILER}'`;
    const r = runScript(script, shellEvent(TERMINAL, command), root);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/co-author/i);
    // O script já lia `command`; o gap real é o matcher: sem tools: ampliado o
    // Claude Code nunca invoca o guard para run_in_terminal.
    runSetup({ env: claudeEnv, root, write: true });
    const [entry] = entriesFor(readSettings(root), "PreToolUse", "protect-authorship");
    expect(new RegExp(`^(${entry?.matcher ?? ""})$`).test(TERMINAL)).toBe(true);
  });
});

describe("código não-shell em ferramenta MCP de shell não é avaliado como comando", () => {
  it("javascript que menciona rm -rf passa", () => {
    const root = project();
    const script = scriptFor("guard-destructive");
    const r = runScript(script, { session_id: "s", tool_name: MCP_SHELL, tool_input: { language: "javascript", code: "const s = 'rm -rf /'" } }, root);
    expect(r.status).toBe(0);
    expect(r.stderr.trim()).toBe("");
    // E o mesmo texto como shell continua bloqueado — prova que a distinção é a linguagem.
    expect(runScript(script, shellEvent(MCP_SHELL, "rm -rf /"), root).status).toBe(2);
  });
});

describe("ferramenta MCP de shell em lote avalia cada comando da lista", () => {
  it("cat .env no meio do lote é bloqueado", () => {
    const root = project();
    const script = scriptFor("guard-secrets");
    const r = runScript(script, { session_id: "s", tool_name: MCP_SHELL_BATCH, tool_input: { commands: ["ls", "cat .env", "pwd"] } }, root);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/credential/i);
  });
});

describe("os três guards declaram tools: cobrindo as ferramentas de shell", () => {
  it("matcher no settings.json e regex que exclui o playwright", () => {
    const root = project();
    runSetup({ env: claudeEnv, root, write: true });
    const s = readSettings(root);
    for (const name of ["guard-destructive", "guard-secrets", "protect-authorship"]) {
      const [entry] = entriesFor(s, "PreToolUse", name);
      expect(entry?.matcher, name).toBe(TOOLS_REGEX);
    }
    const re = new RegExp(`^(${TOOLS_REGEX})$`);
    expect(re.test("Bash")).toBe(true);
    expect(re.test(MCP_SHELL)).toBe(true);
    expect(re.test(MCP_SHELL_BATCH)).toBe(true);
    expect(re.test(TERMINAL)).toBe(true);
    expect(re.test(PLAYWRIGHT_CODE)).toBe(false);
    expect(re.test("Read")).toBe(false);
  });
});
