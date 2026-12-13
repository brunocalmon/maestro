import { afterEach, describe, expect, it } from "vitest";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { stringify } from "yaml";
import { AGENTS_DIR, defaultAgentDeclarations } from "../src/config/schema";
import { makeTicketRepo, outLines, seedTicket, ticket } from "./ticket-fixtures";
import type { TaskRepo } from "./task-fixtures";

let repo: TaskRepo;
let dir: string;
afterEach(() => repo?.cleanup());

function write(path: string, text: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

const setup = (): void => {
  repo = makeTicketRepo();
  dir = seedTicket(repo);
};
const record = (name = "001-executor-brief.md"): void => write(join(dir, "delegations", name), "# brief\n");
const audit = (...parts: string[]): void => write(join(dir, "AUDIT.md"), `# Audit\n\n${parts.join("\n\n")}\n`);
const HEAD = "| Agent | Task | Stipulated context | Chosen model | Recommended model | Justification |\n|---|---|---|---|---|---|";
const row = (agent: string, model: string, recommended = model): string => `| ${agent} | t | c | ${model} | ${recommended} | why |`;
const plan = (decision: string, rows: string[] = [row("executor", "sonnet")], title = "## Orchestration plan"): string =>
  [title, "", HEAD, ...rows, "", `**Decision:** ${decision}`].join("\n");

/** `.maestro/config.yaml` with the factory agents, each model replaceable. */
function config(models: Partial<Record<"maestro" | "executor" | "antagonist", string>> = {}, extra: Record<string, unknown> = {}): void {
  const agents = defaultAgentDeclarations();
  for (const [name, model] of Object.entries(models)) agents[name as "executor"].model = model;
  write(join(repo.project, ".maestro", "config.yaml"), stringify({ agents, ...extra }));
}

const d1 = () => {
  const r = ticket(repo.project, "check");
  return { exitCode: r.exitCode, lines: outLines(r).filter((l) => l.split(" ")[1] === "D1") };
};
const levels = (): string[] => d1().lines.map((l) => l.split(" ")[0]!);

describe("ticket check D1: the orchestration plan", () => {
  it("is OK on a new ticket with no delegation", () => {
    setup();
    expect(d1().lines).toEqual(["OK D1 no delegation is recorded and no agent is above its default model"]);
  });

  it("does not count the README files or the briefing template as delegation records", () => {
    setup();
    for (const name of ["README.md", "000-README.md", "briefing.md"]) record(name);
    expect(levels()).toEqual(["OK"]);
  });

  it("FAILs when there is a delegation record and no AUDIT.md", () => {
    setup();
    record();
    rmSync(join(dir, "AUDIT.md"));
    const r = d1();
    expect(r.exitCode).toBe(1);
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0]).toMatch(/^FAIL D1 delegations\/001-executor-brief\.md is a delegation record and AUDIT\.md has no approved plan: the file is missing/);
  });

  it.each([
    ["no plan section", "## Round 1 — verification\n\nVERDICT: APPROVED"],
    ["an unfilled template", plan("<approved / not approved, by the human>", ["| <executor> | <task> | <x> | <y> | <z> | <w> |"])],
    ["a decision worded otherwise", plan("approved but not yet")],
    ["a last plan that is not approved", `${plan("approved")}\n\n${plan("not approved", undefined, "## Orchestration plan — 2")}`],
  ])("FAILs with %s, as guard-delegation-plan refuses", (_, text) => {
    setup();
    record();
    audit(text);
    expect(levels()).toEqual(["FAIL"]);
  });

  it("is OK with a delegation record and an approved plan", () => {
    setup();
    record();
    audit(plan("approved by the human (2026-01-01)"));
    expect(d1().lines).toEqual(["OK D1 AUDIT.md records an approved orchestration plan and no agent is above its default model"]);
  });
});

describe("ticket check D1: a model above the default", () => {
  it.each(["opus", "fable"])("FAILs for %s on a sonnet role with no approved row, delegation or not", (model) => {
    setup();
    config({ executor: model });
    const r = d1();
    expect(r.exitCode).toBe(1);
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0]).toContain(`FAIL D1 agent executor declares model ${model}, above the default sonnet of the executor role`);
  });

  it("is OK when an approved plan has a row naming the role and the model, an earlier plan included", () => {
    setup();
    config({ executor: "opus", antagonist: "fable" });
    audit(
      plan("approved", [row("executor (003)", "opus"), row("antagonist", "fable")]),
      plan("approved", undefined, "## Orchestration plan — 2"),
    );
    expect(levels()).toEqual(["OK"]);
  });

  it.each([
    ["the plan is not approved", plan("not approved", [row("executor", "opus")])],
    ["the row names another role", plan("approved", [row("antagonist", "opus")])],
    ["the row names another model", plan("approved", [row("executor", "fable")])],
    ["the model is only the recommended one", plan("approved", [row("executor", "sonnet", "opus")])],
    ["the row still has a placeholder", plan("approved", [row("executor", "sonnet"), "| executor | <task> | c | opus | opus | why |"])],
    ["the row is outside a plan section", `${plan("approved")}\n\n## Notes\n\n${HEAD}\n${row("executor", "opus")}\n\n**Decision:** approved`],
  ])("FAILs when %s", (_, text) => {
    setup();
    config({ executor: "opus" });
    audit(text);
    expect(levels()).toEqual(["FAIL"]);
  });

  it("does not judge a model below or at the default, nor inherit", () => {
    setup();
    config({ executor: "haiku", antagonist: "inherit", maestro: "inherit" });
    expect(levels()).toEqual(["OK"]);
  });

  it("does not judge a ranked model of the maestro, whose default is inherit", () => {
    setup();
    config({ maestro: "opus" });
    expect(levels()).toEqual(["OK"]);
  });

  it("WARNs on a model name outside the ranking and exits 0", () => {
    setup();
    config({ executor: "claude-something-9" });
    const r = d1();
    expect(r.exitCode).toBe(0);
    expect(r.lines).toEqual(["WARN D1 agent executor declares model claude-something-9, which is not ranked (haiku, sonnet, opus, fable); it is not judged"]);
  });

  it("does not judge a disabled agent", () => {
    setup();
    const agents = defaultAgentDeclarations();
    agents.executor = { ...agents.executor, model: "opus", enabled: false };
    write(join(repo.project, ".maestro", "config.yaml"), stringify({ agents }));
    expect(levels()).toEqual(["OK"]);
  });

  it("judges the maestro.subagents entries by their role instead of the two default agents", () => {
    setup();
    const set = (value: string) => ({ value, mode: "required" });
    const entry = (name: string, role: string, model: string) => ({ identity: { name: set(name) }, role, cognition: { model: set(model) } });
    for (const role of ["executor", "antagonist"]) write(join(repo.project, AGENTS_DIR, role, "behavior.md"), "behave\n");
    config({ executor: "opus" }, { maestro: { subagents: [entry("backend", "executor", "fable"), entry("critic", "antagonist", "sonnet")] } });
    const lines = d1().lines;
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("FAIL D1 agent backend declares model fable, above the default sonnet of the executor role");
    audit(plan("approved", [row("executor", "fable")]));
    expect(levels()).toEqual(["OK"]);
  });

  it("WARNs that the models were not checked when the subagent list is refused", () => {
    setup();
    config({}, { maestro: { subagents: "nope" } });
    expect(d1().lines).toEqual([expect.stringMatching(/^WARN D1 not checked: the models of the agents, /)]);
  });
});
