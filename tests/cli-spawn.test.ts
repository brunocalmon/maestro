import { describe, it, expect } from "vitest";

describe("stdout e stderr são relatados como texto bruto", () => {
  it("devolve os dois como texto, sem interpretação", async () => {
    const { spawnCliAgent } = await import("../src/delegation/cli-spawn");

    const result = spawnCliAgent("node", ["-e", "process.stdout.write('ola'); process.stderr.write('aviso')"], {});

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.stdout).toBe("ola");
      expect(result.stderr).toBe("aviso");
    }
  });
});

describe("o código de saída é repassado", () => {
  it("um comando que sai com código 3 devolve exitCode 3", async () => {
    const { spawnCliAgent } = await import("../src/delegation/cli-spawn");

    const result = spawnCliAgent("node", ["-e", "process.exit(3)"], {});

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.exitCode).toBe(3);
  });
});

describe("timeout produz erro claro, sem travar", () => {
  it("um comando que nunca termina produz resultado de timeout", async () => {
    const { spawnCliAgent } = await import("../src/delegation/cli-spawn");

    const result = spawnCliAgent("node", ["-e", "setInterval(() => {}, 1000)"], { timeoutMs: 300 });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/timeout/i);
  }, 10000);
});
