import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const workflow = readFileSync(resolve(__dirname, "..", ".github", "workflows", "ci.yml"), "utf8");
const pkg = JSON.parse(readFileSync(resolve(__dirname, "..", "package.json"), "utf8"));

describe("o workflow declara a imagem como maestro", () => {
  it("o job docker referencia maestro como nome de imagem", () => {
    expect(workflow).toMatch(/maestro/);
  });
});

describe("o workflow não referencia o repositório Docker Hub antigo", () => {
  it("nenhuma ocorrência de common-rules-server no workflow", () => {
    expect(workflow).not.toMatch(/common-rules-server/);
  });
});

describe("package.json declara o repositório renomeado", () => {
  it("repository.url referencia o repositório maestro", () => {
    expect(pkg.repository?.url ?? "").toMatch(/maestro/);
  });
});
