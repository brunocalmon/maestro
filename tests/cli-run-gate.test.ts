import { describe, it, expect } from "vitest";

describe("cada spawn real pede decisão antes de rodar", () => {
  it("decisão positiva injetada inicia o spawn", async () => {
    const { decideSpawn } = await import("../src/delegation/cli-gate");

    const result = decideSpawn(() => true);

    expect(result.approved).toBe(true);
  });
});

describe("recusar um agente não impede os demais", () => {
  it("recusar o primeiro de dois não impede o segundo, com decisão positiva", async () => {
    const { decideSpawn } = await import("../src/delegation/cli-gate");

    const first = decideSpawn(() => false);
    const second = decideSpawn(() => true);

    expect(first.approved).toBe(false);
    expect(second.approved).toBe(true);
  });
});

describe("ausência ou documento malformado é recusa", () => {
  it("fonte de decisão que lança é tratada como recusa, sem spawn", async () => {
    const { decideSpawn } = await import("../src/delegation/cli-gate");

    const result = decideSpawn(() => {
      throw new Error("entrada malformada");
    });

    expect(result.approved).toBe(false);
  });
});
