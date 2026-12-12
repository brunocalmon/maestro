import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";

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

interface Step { run?: string; uses?: string; if?: string; with?: { script?: string } }
const steps: Step[] = parse(workflow).jobs.test.steps;
const coverageRun = steps.find((step) => step.run?.includes("--coverage"));
const report = steps.find((step) => step.with?.script?.includes("coverage-summary.json"));

const metric = (covered: number, total: number, pct: number) => ({ covered, total, pct, skipped: 0 });
const summaryJson = JSON.stringify({
  total: {
    lines: metric(90, 100, 90),
    statements: metric(176, 200, 88),
    functions: metric(19, 20, 95),
    branches: metric(30, 40, 75),
  },
  "/repo/src/secret-file.ts": { lines: metric(1, 1, 100) },
});

interface Comment { id: number; body: string; user: { login: string } }
interface Written { issue_number?: number; comment_id?: number; body: string }

/** Runs the report step's script as actions/github-script would, against stubs. */
async function runReport(comments: Comment[], pullRequest = true) {
  const created: Written[] = [];
  const updated: Written[] = [];
  let summary = "";
  const listComments = () => {};
  const github = {
    paginate: async (route: unknown) => (route === listComments ? comments : []),
    rest: {
      issues: {
        listComments,
        createComment: async (args: Written) => void created.push(args),
        updateComment: async (args: Written) => void updated.push(args),
      },
    },
  };
  const context = {
    repo: { owner: "o", repo: "r" },
    serverUrl: "https://github.com",
    runId: 42,
    sha: "1111111aaaaaaa",
    payload: pullRequest ? { pull_request: { number: 13, head: { sha: "2222222bbbbbbb" } } } : {},
  };
  const core = {
    summary: {
      addRaw(text: string) {
        summary += text;
        return this;
      },
      write: async () => {},
    },
  };
  const fakeRequire = () => ({ readFileSync: () => summaryJson });
  const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
  await new AsyncFunction("require", "github", "context", "core", report?.with?.script ?? "")(
    fakeRequire,
    github,
    context,
    core,
  );
  return { created, updated, summary };
}

const marker = "<!-- maestro-coverage -->";

describe("the CI coverage report", () => {
  it("produces the json summary without a pipe that could hide the exit code", () => {
    expect(coverageRun?.run).toContain("--coverage.reporter=json-summary");
    expect(coverageRun?.run).not.toContain("|");
  });

  it("creates one short comment with the totals, the commit and the run", async () => {
    const { created, updated, summary } = await runReport([]);
    expect(updated).toEqual([]);
    expect(created).toHaveLength(1);
    expect(created[0].issue_number).toBe(13);
    const body = created[0].body;
    expect(body.startsWith(marker)).toBe(true);
    expect(body).toContain("| Statements | 88% | 176/200 |");
    expect(body).toContain("| Branches | 75% | 30/40 |");
    expect(body).toContain("| Functions | 95% | 19/20 |");
    expect(body).toContain("| Lines | 90% | 90/100 |");
    expect(body).toContain("2222222");
    expect(body).toContain("https://github.com/o/r/actions/runs/42");
    expect(body).not.toContain("secret-file");
    expect(summary).toBe(body);
  });

  it("updates the bot's own previous comment instead of adding one", async () => {
    const { created, updated } = await runReport([
      { id: 7, body: `${marker}\nold`, user: { login: "github-actions[bot]" } },
    ]);
    expect(created).toEqual([]);
    expect(updated).toHaveLength(1);
    expect(updated[0].comment_id).toBe(7);
  });

  it("ignores a marker posted by someone else", async () => {
    const { created, updated } = await runReport([
      { id: 8, body: marker, user: { login: "someone" } },
    ]);
    expect(updated).toEqual([]);
    expect(created).toHaveLength(1);
  });

  it("writes only the job summary outside a pull request", async () => {
    const { created, updated, summary } = await runReport([], false);
    expect([...created, ...updated]).toEqual([]);
    expect(summary).toContain("| Lines | 90% | 90/100 |");
    expect(summary).toContain("1111111");
    expect(report?.if).toBeUndefined();
  });
});
