import { describe, it, expect } from "vitest";
import { runSetup } from "../src/setup/run";
import { detectEnvironment } from "../src/setup/env";
import { fileTree, project } from "./aprovacao-fixtures";

describe("the document denies the run", () => {
  const run = (root: string) => runSetup({
    env: detectEnvironment(root), root, write: true,
    approval: { context: { hasTerminal: () => false }, stdin: { read: () => '{"approved": false}' } },
  });

  it("no file is created", () => {
    const root = project();
    const before = fileTree(root);
    run(root);
    expect(fileTree(root)).toEqual(before);
  });

  it("the report states the refusal", () => {
    const root = project();
    expect(run(root).report).toMatch(/refused/i);
  });

  it("the exit code isn't a success one", () => {
    const root = project();
    expect(run(root).exitCode).not.toBe(0);
  });
});
