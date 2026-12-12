/** The person's alias: local state that `setup` writes once and `docs new` reads. */
import { afterEach, describe, expect, it } from "vitest";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { userInfo } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { runSetup, type SetupOptions, type SetupResult } from "../src/setup/run";
import { claudeEnv } from "./helpers-hooks";
import { git, makeTaskRepo, type TaskRepo } from "./task-fixtures";

let repo: TaskRepo;
afterEach(() => repo?.cleanup());

const FILE = ".maestro/state/user.yaml";
const login = userInfo().username.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const fresh = (name = "José da Silva"): string => {
  repo = makeTaskRepo();
  git(repo.project, "config", "user.name", name);
  mkdirSync(join(repo.project, ".claude"), { recursive: true });
  return repo.project;
};
const setup = (root: string, extra: Partial<SetupOptions> = {}): SetupResult => runSetup({ env: claudeEnv, root, write: true, ...extra });
const read = (root: string): string => readFileSync(join(root, FILE), "utf8");
const put = (root: string, text: string): void => {
  mkdirSync(join(root, ".maestro", "state"), { recursive: true });
  writeFileSync(join(root, FILE), text);
};

describe("maestro setup writes the alias once", () => {
  it("suggests a slug of git user.name, keeps it out of git and reports how to change it", () => {
    const root = fresh();
    const r = setup(root);
    expect(r.exitCode, r.report).toBe(0);
    expect(read(root)).toBe("alias: jose-da-silva\n");
    expect(spawnSync("git", ["check-ignore", "-q", FILE], { cwd: root }).status).toBe(0);
    expect(r.report).toContain("alias jose-da-silva");
    expect(r.report).toContain("git config user.name");
    expect(r.report).toContain(`edit ${FILE}`);
    expect(r.written).toContain(FILE);
  });

  it("falls back to the system login without a git name", () => {
    const root = fresh("");
    const r = setup(root);
    expect(read(root)).toBe(`alias: ${login}\n`);
    expect(r.report).toContain("system login");
  });

  it.each(["jose@example.org", "Jose <jose@example.org>"])("never takes a git name that looks like an e-mail: %s", (name) => {
    const root = fresh(name);
    setup(root);
    expect(read(root)).toBe(`alias: ${login}\n`);
  });

  it("takes the value the person gives over the suggestion", () => {
    const root = fresh();
    setup(root, { alias: "zed-9" });
    expect(read(root)).toBe("alias: zed-9\n");
  });

  it("refuses an invalid given value and writes nothing", () => {
    const root = fresh();
    const r = setup(root, { alias: "jose@example.org" });
    expect(r.exitCode).toBe(1);
    expect(r.report).toContain("lowercase letters, digits and hyphens");
    expect(existsSync(join(root, ".maestro"))).toBe(false);
  });

  it("never overwrites an existing file, and says the given value was not applied", () => {
    const root = fresh();
    put(root, "# mine\nalias: keep-me\n");
    const r = setup(root, { alias: "other" });
    expect(read(root)).toBe("# mine\nalias: keep-me\n");
    expect(r.report).toContain("alias keep-me");
    expect(r.report).toContain("other not applied");
  });

  it("leaves an invalid existing file as it is and warns", () => {
    const root = fresh();
    put(root, "alias: Not Valid\n");
    const r = setup(root);
    expect(read(root)).toBe("alias: Not Valid\n");
    expect(r.report).toContain(`WARN alias: ${join(root, FILE)} holds no valid alias`);
  });

  it("writes it on an already configured project that has none", () => {
    const root = fresh();
    const one = setup(root);
    rmSync(join(root, FILE));
    const two = setup(root, { previous: one.record });
    expect(two.report).toContain("already configured");
    expect(read(root)).toBe("alias: jose-da-silva\n");
  });

  it("writes nothing on a dry run or a refused approval, and asks nothing", () => {
    const root = fresh();
    const askAlias = (): string => {
      throw new Error("the alias must not be asked");
    };
    setup(root, { dryRun: true, askAlias });
    setup(root, { askAlias, approval: { source: { ask: () => false } } });
    expect(existsSync(join(root, FILE))).toBe(false);
  });

  it("in a linked worktree, keeps the alias of the main checkout instead of writing another", () => {
    const root = fresh();
    put(root, "alias: main-one\n");
    git(root, "worktree", "add", repo.worktree, "-b", "side");
    mkdirSync(join(repo.worktree, ".claude"), { recursive: true });
    const r = setup(repo.worktree);
    expect(existsSync(join(repo.worktree, FILE))).toBe(false);
    expect(r.report).toContain("alias main-one");
  });
});

describe("maestro setup asks for the alias on a terminal", () => {
  const answers = (...list: string[]) => {
    const seen: (string | null)[] = [];
    return { seen, askAlias: (suggestion: string | null): string => (seen.push(suggestion), list.shift() ?? "") };
  };

  it("takes the typed value and shows the suggestion", () => {
    const root = fresh();
    const a = answers(" typed \n");
    setup(root, { askAlias: a.askAlias });
    expect(a.seen).toEqual(["jose-da-silva"]);
    expect(read(root)).toBe("alias: typed\n");
  });

  it("an empty answer takes the suggestion", () => {
    const root = fresh();
    setup(root, { askAlias: answers("").askAlias });
    expect(read(root)).toBe("alias: jose-da-silva\n");
  });

  it("asks again after an invalid answer, at most three times, then takes the suggestion and says so", () => {
    const root = fresh();
    const a = answers("No Way", "ok");
    setup(root, { askAlias: a.askAlias });
    expect(a.seen).toHaveLength(2);
    expect(read(root)).toBe("alias: ok\n");
    rmSync(join(root, FILE));
    const b = answers("A", "B", "C", "d");
    const r = setup(root, { askAlias: b.askAlias });
    expect(b.seen).toHaveLength(3);
    expect(read(root)).toBe("alias: jose-da-silva\n");
    expect(r.report).toContain("not a valid alias");
  });

  it("does not ask when the file exists or a value was given", () => {
    const root = fresh();
    const a = answers("x");
    setup(root, { alias: "given", askAlias: a.askAlias });
    setup(root, { askAlias: a.askAlias });
    expect(a.seen).toEqual([]);
  });
});
