import { afterEach, describe, expect, it } from "vitest";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { userInfo } from "node:os";
import { dirname, join } from "node:path";
import { parse } from "yaml";
import { formatDocs } from "../src/docs/command";
import { initDocs } from "../src/docs/init";
import { KINDS } from "../src/docs/layout";
import { docsStatus, newDoc } from "../src/docs/record";
import { git, makeTaskRepo, type TaskRepo } from "./task-fixtures";

let repo: TaskRepo;
afterEach(() => repo?.cleanup());

const put = (rel: string, text: string): void => {
  const path = join(repo.project, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};
const read = (rel: string): string => readFileSync(join(repo.project, rel), "utf8");
const tree = (): string[] => (readdirSync(repo.project, { recursive: true }) as string[]).filter((f) => !f.startsWith(".git")).sort();
const initialised = (): void => {
  repo = makeTaskRepo();
  expect(initDocs(repo.project).exitCode).toBe(0);
};
const today = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const header = (rel: string): Record<string, unknown> => parse(/^---\n([\s\S]*?)\n---\n/.exec(read(rel))![1]!) as Record<string, unknown>;
const headings = (rel: string): string[] => [...read(rel).matchAll(/^## (.+)$/gm)].map((m) => m[1]!);

const CASES = [
  ["brainstorm", true, []],
  ["discussion", true, ["Question", "Positions", "Outcome"]],
  ["rfc", false, ["Problem", "Proposal", "Alternatives", "Open questions"]],
  ["prd", false, ["Problem", "Users", "Requirements", "Out of scope"]],
  ["issue", false, ["Evidence", "State"]],
] as const;

describe("maestro docs new", () => {
  it.each(CASES)("creates a %s with the header, a title and its sections", (kind, dated, sections) => {
    initialised();
    git(repo.project, "config", "user.name", "José da Silva");
    const r = newDoc(repo.project, kind, "my-idea-2", undefined);
    expect(r.exitCode, r.output).toBe(0);
    expect(r.output).not.toContain("FAIL");
    const file = `docs/${kind}s/${dated ? `${today()}-` : ""}my-idea-2.md`;
    expect(r.output).toContain(`created ${file}`);
    expect(header(file)).toEqual({ author: "jose-da-silva", participants: ["jose-da-silva"], date: today(), ticket: null, status: "open", origin: null });
    expect(read(file)).not.toContain("t@example.com");
    expect(read(file)).toMatch(/\n---\n\n# My idea 2\n/);
    expect(headings(file)).toEqual(sections);
  });

  it("records the ticket given with --ticket", () => {
    initialised();
    put("docs/tickets/T-1/INDEX.md", "# T-1\n");
    const r = formatDocsIn(["new", "rfc", "x", "--ticket", "T-1"]);
    expect(r.exitCode, r.output).toBe(0);
    expect(header("docs/rfcs/x.md")["ticket"]).toBe("T-1");
  });

  it("falls back to the system login when git has no usable name, never to the e-mail", () => {
    initialised();
    git(repo.project, "config", "user.name", "");
    expect(newDoc(repo.project, "rfc", "x", undefined).exitCode).toBe(0);
    const login = userInfo().username.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    expect(header("docs/rfcs/x.md")["author"]).toBe(login);
  });

  it("takes author and participants from the alias of the person", () => {
    initialised();
    put(".maestro/state/user.yaml", "alias: bru-9\n");
    expect(newDoc(repo.project, "rfc", "x", undefined).exitCode).toBe(0);
    expect(header("docs/rfcs/x.md")).toMatchObject({ author: "bru-9", participants: ["bru-9"] });
  });

  it("an alias of digits stays text", () => {
    initialised();
    put(".maestro/state/user.yaml", "alias: 007\n");
    expect(newDoc(repo.project, "rfc", "x", undefined).exitCode).toBe(0);
    expect(header("docs/rfcs/x.md")["author"]).toBe("007");
  });

  it.each(["alias: Not Valid\n", "alias: a@b.org\n", "alias: [a]\n", "other: x\n", "", ": : :\n"])("falls back to git user.name when the file is invalid: %j", (text) => {
    initialised();
    put(".maestro/state/user.yaml", text);
    const r = newDoc(repo.project, "rfc", "x", undefined);
    expect(r.exitCode, r.output).toBe(0);
    expect(header("docs/rfcs/x.md")["author"]).toBe("test");
  });

  it("in a linked worktree reads the alias of the main checkout, its own file first", () => {
    initialised();
    put(".maestro/state/user.yaml", "alias: main-one\n");
    git(repo.project, "worktree", "add", repo.worktree, "-b", "side");
    expect(initDocs(repo.worktree).exitCode).toBe(0);
    const author = (slug: string): unknown => {
      expect(newDoc(repo.worktree, "rfc", slug, undefined).exitCode).toBe(0);
      return parse(/^---\n([\s\S]*?)\n---\n/.exec(readFileSync(join(repo.worktree, `docs/rfcs/${slug}.md`), "utf8"))![1]!).author;
    };
    expect(author("x")).toBe("main-one");
    mkdirSync(join(repo.worktree, ".maestro", "state"), { recursive: true });
    writeFileSync(join(repo.worktree, ".maestro", "state", "user.yaml"), "alias: own\n");
    expect(author("y")).toBe("own");
  });

  it("never takes a git name that looks like an e-mail", () => {
    initialised();
    git(repo.project, "config", "user.name", "jose@example.org");
    expect(newDoc(repo.project, "rfc", "x", undefined).exitCode).toBe(0);
    expect(read("docs/rfcs/x.md")).not.toContain("example");
  });

  it("refuses a duplicate and leaves the file as it is", () => {
    initialised();
    put("docs/rfcs/x.md", "mine\n");
    const before = tree();
    const r = newDoc(repo.project, "rfc", "x", undefined);
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("FAIL N5 docs/rfcs/x.md already exists; nothing was written");
    expect(read("docs/rfcs/x.md")).toBe("mine\n");
    expect(tree()).toEqual(before);
  });

  it.each(["../x", "a/b", "A", "a b", "a_b", "a.md", "", "é"])("a bad slug %j is a usage error that writes nothing", (slug) => {
    initialised();
    const before = tree();
    const r = formatDocsIn(["new", "rfc", slug]);
    expect(r.exitCode).toBe(2);
    expect(tree()).toEqual(before);
  });

  it("an unknown kind and a malformed command line are usage errors that write nothing", () => {
    initialised();
    const before = tree();
    for (const args of [["new"], ["new", "rfc"], ["new", "adr", "x"], ["new", "constructor", "x"], ["new", "rfc", "x", "y"], ["new", "rfc", "x", "--force"], ["new", "rfc", "x", "--ticket"], ["new", "rfc", "x", "--ticket", "a", "--ticket", "b"]])
      expect(formatDocsIn(args).exitCode, args.join(" ")).toBe(2);
    expect(tree()).toEqual(before);
    expect(formatDocs(["new", "--help"]).exitCode).toBe(0);
    expect(formatDocs(["status", "--help"]).exitCode).toBe(0);
    expect(formatDocs(["status", "x"]).exitCode).toBe(2);
    expect(formatDocs(["--help"]).output).toMatch(/new[\s\S]*status/);
  });

  it.each(["T-9", "..", ".", "_template", "T-1/delegations", ""])("an unknown ticket %j is a FAIL that writes nothing", (ticket) => {
    initialised();
    put("docs/tickets/T-1/delegations/x.md", "x\n");
    const before = tree();
    const r = newDoc(repo.project, "rfc", "x", ticket);
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("FAIL N3");
    expect(tree()).toEqual(before);
  });

  it("a missing kind folder is a FAIL that points to docs init and creates nothing", () => {
    initialised();
    rmSync(join(repo.project, "docs/prds"), { recursive: true });
    const before = tree();
    const r = newDoc(repo.project, "prd", "x", undefined);
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("FAIL N2 docs/prds/ does not exist; run `maestro docs init`");
    expect(tree()).toEqual(before);
    expect(existsSync(join(repo.project, "docs/prds"))).toBe(false);
  });

  it("uses workflow.docs.root from the git root, from any subfolder", () => {
    repo = makeTaskRepo();
    put(".maestro/config.yaml", "workflow:\n  docs:\n    root: records\n    adr: records/adr\n");
    expect(initDocs(repo.project).exitCode).toBe(0);
    const r = newDoc(join(repo.project, "records/workflow"), "issue", "x", undefined);
    expect(r.exitCode, r.output).toBe(0);
    expect(existsSync(join(repo.project, "records/issues/x.md"))).toBe(true);
  });

  it("outside a git working tree it is a FAIL N1", () => {
    const r = newDoc("/", "rfc", "x", undefined);
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("FAIL N1");
  });
});

/** The command as typed, run from the project. */
function formatDocsIn(args: readonly string[]): ReturnType<typeof formatDocs> {
  const before = process.cwd;
  process.cwd = () => repo.project;
  try {
    return formatDocs(args);
  } finally {
    process.cwd = before;
  }
}

describe("maestro docs status", () => {
  const line = (output: string, kind: string): string => output.split("\n").find((l) => l.startsWith(`OK S2 ${kind}: `))!;

  it("lists the ten kinds, all empty after init (a README and the template are not documents)", () => {
    initialised();
    const before = tree();
    const r = docsStatus(repo.project);
    expect(r.exitCode, r.output).toBe(0);
    for (const kind of KINDS) expect(line(r.output, kind), kind).toBe(`OK S2 ${kind}: 0 documents (empty)`);
    expect(r.output.split("\n").filter((l) => l.startsWith("OK S2 "))).toHaveLength(10);
    expect(tree()).toEqual(before);
  });

  it("counts the documents of each kind, ticket folders and the three findings subfolders", () => {
    initialised();
    put("docs/rfcs/a.md", "a\n");
    put("docs/rfcs/b.md", "b\n");
    put("docs/rfcs/notes.txt", "no\n");
    put("docs/adr/0001-x.md", "x\n");
    put("docs/tickets/T-1/INDEX.md", "# T-1\n");
    put("docs/findings/internal/F1.md", "f\n");
    put("docs/findings/external/F2.md", "f\n");
    put("docs/findings/archived/F3.md", "f\n");
    put("docs/findings/archived/README.md", "r\n");
    const r = docsStatus(repo.project);
    expect(r.exitCode).toBe(0);
    expect(line(r.output, "rfcs")).toBe("OK S2 rfcs: 2 documents");
    expect(line(r.output, "adr")).toBe("OK S2 adr: 1 document");
    expect(line(r.output, "tickets")).toBe("OK S2 tickets: 1 document");
    expect(line(r.output, "findings")).toBe("OK S2 findings: 3 documents");
    expect(line(r.output, "prds")).toBe("OK S2 prds: 0 documents (empty)");
  });

  it("a missing folder is empty, says so and still exits 0", () => {
    repo = makeTaskRepo();
    const r = docsStatus(repo.project);
    expect(r.exitCode).toBe(0);
    expect(line(r.output, "rfcs")).toBe("OK S2 rfcs: 0 documents (empty, no folder: run `maestro docs init`)");
    expect(existsSync(join(repo.project, "docs"))).toBe(false);
  });

  it("outside a git working tree it is a FAIL S1", () => {
    const r = docsStatus("/");
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("FAIL S1");
  });
});
