import { describe, it, expect } from "vitest";
import { run } from "../src/cli";

describe("o comando exige a tarefa", () => {
  it("recusa quando --task não é informado, sem apresentar plano", () => {
    const outcome = run(["plan"]);

    expect(outcome.exitCode).not.toBe(0);
    expect(outcome.output).toMatch(/--task/);
  });
});

describe("o comando publica seu uso", () => {
  it("imprime o uso e sai com zero em --help", () => {
    const outcome = run(["plan", "--help"]);

    expect(outcome.exitCode).toBe(0);
    expect(outcome.output).toMatch(/usage: maestro plan/);
  });
});

describe("flag desconhecida é recusada, não ignorada", () => {
  it("nomeia a opção que não reconhece", () => {
    const outcome = run(["plan", "--task", "x", "--modo-turbo"]);

    expect(outcome.exitCode).not.toBe(0);
    expect(outcome.output).toMatch(/modo-turbo/);
  });
});
