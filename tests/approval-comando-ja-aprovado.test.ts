import { describe, it, expect } from "vitest";
import { partitionByApproval } from "../src/approval/plan";
import { registryFake, itemFake } from "./approval-command-fixtures";

describe("an unknown command asks for approval", () => {
  it("an empty registry, a pending skills command appears as pending", () => {
    const registry = registryFake([]);
    const item = itemFake("skills", "install skills from mattpocock", "node", ["cli.mjs", "add", "mattpocock/skills"]);
    const { approved, pending } = partitionByApproval(registry, [item]);
    expect(pending).toEqual([item]);
    expect(approved).toEqual([]);
  });
});

describe("an already approved command, identical argv, isn't asked again", () => {
  it("a command with the exact argv already registered doesn't appear as pending, even after drift", () => {
    const item = itemFake("skills", "install skills from mattpocock", "node", ["cli.mjs", "add", "mattpocock/skills"]);
    const registry = registryFake([{ bin: item.bin, args: item.args }]);
    const { approved, pending } = partitionByApproval(registry, [item]);
    expect(approved).toEqual([item]);
    expect(pending).toEqual([]);
  });
});
