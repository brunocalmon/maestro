import { describe, it, expect } from "vitest";
import type { TelemetryRecord } from "../src/telemetry/store";

const record = (): TelemetryRecord => ({
  trace: "trace-x",
  agents: [
    {
      agent: "maestro",
      backend: "claude",
      model: "qwen3:8b",
      startedAt: "2026-09-07T00:00:00.000Z",
      durationMs: 120,
      outcome: "ran",
      exitCode: 0,
    },
  ],
});

describe("maestro report apresenta os registros de um trace", () => {
  it("nomeia agente, backend, modelo e resultado de cada registro", async () => {
    const { renderTelemetry } = await import("../src/telemetry/render");

    const text = renderTelemetry(record());

    expect(text).toMatch(/maestro/);
    expect(text).toMatch(/claude/);
    expect(text).toMatch(/qwen3:8b/);
    expect(text).toMatch(/ran|exitCode: 0/);
  });
});

describe("relatório com só recusas ainda é legível", () => {
  it("nomeia cada recusa e seu motivo, sem exigir nenhum registro ran", async () => {
    const { renderTelemetry } = await import("../src/telemetry/render");
    const refusedOnly: TelemetryRecord = {
      trace: "trace-y",
      agents: [
        {
          agent: "maestro",
          backend: "agy",
          model: "qwen3:8b",
          startedAt: "2026-09-07T00:00:00.000Z",
          durationMs: 3,
          outcome: "refused",
          stage: "tools",
          reason: "backend agy has no tools allowlist",
        },
      ],
    };

    const text = renderTelemetry(refusedOnly);

    expect(text).toMatch(/refused/);
    expect(text).toMatch(/tools allowlist/);
  });
});
