import { describe, it, expect } from "vitest";
import { runSetup } from "../src/setup/run";
import { detectEnvironment } from "../src/setup/env";
import { fileTree, project } from "./aprovacao-fixtures";

const runWith = (root: string, text: string) => runSetup({
  env: detectEnvironment(root), root, write: true,
  approval: { context: { hasTerminal: () => false }, stdin: { read: () => text } },
});

describe("Edge case — valid JSON, an object, missing the decision field", () => {
  it("an empty object is a refusal", () => {
    const root = project();
    expect(runWith(root, "{}").exitCode).not.toBe(0);
  });

  it("no file is created", () => {
    const root = project();
    const before = fileTree(root);
    runWith(root, "{}");
    expect(fileTree(root)).toEqual(before);
  });

  it("an object with other fields, but no approved, is also a refusal", () => {
    const root = project();
    expect(runWith(root, '{"comment": "approved in chat"}').exitCode).not.toBe(0);
  });
});
