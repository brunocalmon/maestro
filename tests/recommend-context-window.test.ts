import { describe, it, expect } from "vitest";
import { recommend } from "../src/models/recommend";
import { backends, snapshot, BIG_SMALL_WINDOW, SMALL_BIG_WINDOW, countingReader, capacity } from "./recommend-fixtures";

const both = snapshot([BIG_SMALL_WINDOW, SMALL_BIG_WINDOW]);

describe("janela insuficiente descarta o modelo", () => {
  it("o maior que cabe perde para o de janela suficiente", () => {
    const r = recommend(backends, both, capacity, {}, { name: "revisao", contextWindowMin: 100_000 }, countingReader([]));

    expect(r.localModel).toBe("medio:8b");
  });
});

describe("entre os viáveis, o maior continua vencendo", () => {
  it("dois modelos satisfazem a janela e o maior é escolhido", () => {
    const r = recommend(backends, both, capacity, {}, { name: "ajuste", contextWindowMin: 4_000 }, countingReader([]));

    expect(r.localModel).toBe("grande:14b");
  });
});

describe("nenhum viável declara o motivo", () => {
  it("nenhum modelo alcança o mínimo: sem recomendação, com motivo no relatório", () => {
    const r = recommend(backends, both, capacity, {}, { name: "gigante", contextWindowMin: 1_000_000 }, countingReader([]));

    expect(r.localModel).toBeNull();
    expect(r.report).toMatch(/1000000|1_000_000|1000000/);
    expect(r.report).toMatch(/131072/);
  });
});
