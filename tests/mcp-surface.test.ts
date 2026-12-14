import { describe, it, expect } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "../src/mcp/server";
import { readVersion } from "../src/version";

/** Connects a client to the server over an in-memory transport, no subprocess. */
async function connect(): Promise<Client> {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "0.0.0" });
  await Promise.all([createServer().connect(serverSide), client.connect(clientSide)]);
  return client;
}

describe("the listing returns only setup", () => {
  it("exactly one tool exists", async () => {
    expect((await (await connect()).listTools()).tools).toHaveLength(1);
  });

  it("it's called setup", async () => {
    expect((await (await connect()).listTools()).tools[0]?.name).toBe("setup");
  });

  it("its schema declares project_root as required", async () => {
    const tool = (await (await connect()).listTools()).tools[0];
    expect(tool?.inputSchema?.properties).toHaveProperty("project_root");
    expect(tool?.inputSchema?.required).toContain("project_root");
  });
});

describe("no surface from the remaining fatias appears", () => {
  it("there's no approval, agent detection or model selection tool", async () => {
    const names = (await (await connect()).listTools()).tools.map((t) => t.name);
    for (const n of names) expect(n).toBe("setup");
  });

  it("the terminal command's surface doesn't gain its own MCP tool", async () => {
    const { COMMANDS } = await import("../src/cli");
    // The list grows as slices land — `plan` arrived with the orchestration plan. What
    // this guards isn't the size of the CLI, it's that the MCP server keeps
    // exactly one tool while the CLI grows (checked above): every command
    // here must have no counterpart there.
    expect(Object.keys(COMMANDS).sort()).toEqual(["config", "context", "docs", "doctor", "extension", "guard", "setup", "task", "ticket", "version"]);
    const tools = (await (await connect()).listTools()).tools.map((tool) => tool.name);
    for (const command of Object.keys(COMMANDS)) {
      if (command !== "setup") expect(tools).not.toContain(command);
    }
  });
});

describe("the server identifies itself to the client", () => {
  it("declares its name", async () => {
    expect((await connect()).getServerVersion()?.name).toBe("maestro");
  });

  it("declares the same version the terminal command reports", async () => {
    expect((await connect()).getServerVersion()?.version).toBe(readVersion());
  });
});
