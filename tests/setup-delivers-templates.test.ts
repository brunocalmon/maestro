import { describe, it, expect } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { runSetup } from "../src/setup/run";
import { detectEnvironment } from "../src/setup/env";
import { readRecordFile } from "../src/setup/write";
import { RECORD_PATH } from "../src/setup/record";
import { assessConfiguration } from "../src/setup/layout";
import { diagnoseMaestroProject } from "../src/doctor/maestro";
import { fileTree, fixedDecision } from "./aprovacao-fixtures";

const WIKI = [
  "INDEX.md",
  "OVERVIEW.md",
  "REQUIREMENTS.md",
  "ARCHITECTURE.md",
  "METHODOLOGY.md",
  "adr/000-index.md",
  "adr/0001-decision-template.md",
  "QUESTIONS.md",
  "FINDINGS.md",
  "REFERENCES.md",
  "LOGBOOK.md",
  "AUDIT.md",
  "delegations/000-README.md",
  "delegations/briefing.md",
];
const SKILL_NAMES = ["ticket-init", "ticket-analyze", "ticket-tdd", "ticket-verify", "delegate"];
const SKILLS = [...SKILL_NAMES.map((n) => `.claude/skills/${n}/SKILL.md`), ".claude/skills/delegate/workflow-rules.md"];
const DELIVERED = [...WIKI.map((f) => `docs/tickets/_template/${f}`), "how-to/local.md", "how-to/docker.md", "how-to/session-directory.md", ...SKILLS].sort();

const blank = (): string => mkdtempSync(join(tmpdir(), "crs-tpl-"));

function setup(root: string) {
  return runSetup({
    env: detectEnvironment(root),
    root,
    write: true,
    target: "claude-code",
    previous: readRecordFile(root, RECORD_PATH),
    approval: { source: fixedDecision(true) },
  });
}

const read = (root: string, path: string): string => readFileSync(join(root, path), "utf8");
const recorded = (root: string) => readRecordFile(root, RECORD_PATH)?.templates ?? [];
const templateFindings = (root: string) => diagnoseMaestroProject(root).filter((f) => f.area === "templates");
// Of the record, only the checksums: its other fields are rewritten by setup on every run.
const snapshot = (root: string) => [
  ...DELIVERED.map((p) => [p, read(root, p), statSync(join(root, p)).mtimeMs]),
  recorded(root),
];

describe("setup delivers the documentation templates, runbooks and workflow skills", () => {
  it("a blank project receives every file, with its checksum recorded", () => {
    const root = blank();
    const result = setup(root);

    for (const path of DELIVERED) expect(read(root, path).trim().length, path).toBeGreaterThan(0);
    expect(recorded(root).map((t) => t.path).sort()).toEqual(DELIVERED);
    expect(result.written).toEqual(expect.arrayContaining(DELIVERED));
    expect(templateFindings(root)).toEqual([]);
  });

  it("a second run changes nothing", () => {
    const root = blank();
    setup(root);
    const before = snapshot(root);
    const tree = fileTree(root);

    setup(root);

    expect(snapshot(root)).toEqual(before);
    expect(fileTree(root)).toEqual(tree);
  });

  it("an edited file stays edited and doctor reports it without writing", () => {
    const root = blank();
    setup(root);
    const original = recorded(root);
    writeFileSync(join(root, "how-to/local.md"), "# mine\n");
    const record = read(root, RECORD_PATH);

    const findings = templateFindings(root);

    expect(findings).toHaveLength(1);
    expect(findings[0]!.level).toBe("WARN");
    expect(findings[0]!.message).toContain("how-to/local.md");
    expect(read(root, "how-to/local.md")).toBe("# mine\n");
    expect(read(root, RECORD_PATH)).toBe(record);

    setup(root);

    expect(read(root, "how-to/local.md")).toBe("# mine\n");
    expect(recorded(root)).toEqual(original);
    expect(templateFindings(root)).toHaveLength(1);
  });

  it("an edited skill stays edited, also on the full path, and doctor reports it without writing", () => {
    const root = blank();
    setup(root);
    const path = ".claude/skills/ticket-tdd/SKILL.md";
    writeFileSync(join(root, path), "# mine\n");
    const record = read(root, RECORD_PATH);

    const findings = templateFindings(root);

    expect(findings.map((f) => f.level)).toEqual(["WARN"]);
    expect(findings[0]!.message).toContain(path);
    expect(read(root, RECORD_PATH)).toBe(record);

    setup(root);
    // Without `previous`, the hooks shortcut is skipped.
    runSetup({ env: detectEnvironment(root), root, write: true, approval: { source: fixedDecision(true) } });

    expect(read(root, path)).toBe("# mine\n");
    expect(templateFindings(root)).toHaveLength(1);
  });

  it("a run that rewrites the record keeps the checksums", () => {
    const root = blank();
    setup(root);
    writeFileSync(join(root, "how-to/docker.md"), "# mine\n");
    const original = recorded(root);

    // Without `previous`, the hooks shortcut is skipped and the record is rebuilt.
    runSetup({ env: detectEnvironment(root), root, write: true, approval: { source: fixedDecision(true) } });

    expect(recorded(root)).toEqual(original);
  });

  it("doctor reports a deleted file and does not recreate it; setup does", () => {
    const root = blank();
    setup(root);
    rmSync(join(root, "docs/tickets/_template/AUDIT.md"));

    expect(templateFindings(root).map((f) => f.message).join()).toContain("docs/tickets/_template/AUDIT.md");
    expect(existsSync(join(root, "docs/tickets/_template/AUDIT.md"))).toBe(false);

    setup(root);

    expect(templateFindings(root)).toEqual([]);
  });

  it("existing documentation comes out intact and is not claimed as delivered", () => {
    const root = blank();
    const mine: Record<string, string> = {
      "docs/guide.md": "# guide\n",
      "docs/adr/0001-mine.md": "# decision\n",
      "docs/tickets/_template/INDEX.md": "# my own index\n",
      "how-to/docker.md": "# my own runbook\n",
    };
    for (const [path, content] of Object.entries(mine)) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), content);
    }

    setup(root);

    for (const [path, content] of Object.entries(mine)) expect(read(root, path), path).toBe(content);
    expect(read(root, "docs/tickets/_template/OVERVIEW.md").trim().length).toBeGreaterThan(0);
    const paths = recorded(root).map((t) => t.path);
    expect(paths).not.toContain("docs/tickets/_template/INDEX.md");
    expect(paths).not.toContain("how-to/docker.md");
    expect(assessConfiguration(root).divergentTemplates).toEqual([]);
  });
});

describe("template content follows the spec", () => {
  const ROOT = resolve(__dirname, "..");
  const spec = readFileSync(join(ROOT, "docs/workflow/spec.md"), "utf8");
  const template = (name: string): string => readFileSync(join(ROOT, "resources/templates", name), "utf8");
  const section = spec.slice(spec.indexOf("### 5.4"), spec.indexOf("### 5.5"));
  const criteria = [...section.matchAll(/^\| [1-9] \| ([^|]+?) \|/gm)].map((m) => m[1]!);

  it("AUDIT.md and the briefing carry the 9 criteria exactly", () => {
    expect(criteria).toHaveLength(9);
    for (const name of ["AUDIT.md", "delegations/briefing.md"]) {
      criteria.forEach((c, i) => expect(template(name), name).toContain(`| ${i + 1} | ${c} |`));
    }
  });

  it("INDEX.md has the front matter and METHODOLOGY.md directly below ARCHITECTURE.md", () => {
    const index = template("INDEX.md");
    expect(index).toMatch(/^---\nticket: .*\nmode: .*\nstatus: .*\ntype: .*\nupdated: .*\n---\n/);
    const rows = index.split("\n").filter((l) => l.startsWith("| ["));
    const at = rows.findIndex((l) => l.includes("(ARCHITECTURE.md)"));
    expect(rows[at + 1]).toContain("(METHODOLOGY.md)");
  });

  it("the briefing has the 7 sections in order", () => {
    const headings = template("delegations/briefing.md").split("\n").filter((l) => l.startsWith("## "));
    expect(headings).toEqual(
      ["Role", "Task", "Acceptance criteria", "Context", "Constraints", "Verification", "Expected output"].map((s) => `## ${s}`),
    );
  });
});

describe("workflow skills", () => {
  const dir = resolve(__dirname, "..", "resources/skills");

  it.each(SKILL_NAMES)("%s states its contract and points to the shared rules and the closing blocks", (name) => {
    const skill = readFileSync(join(dir, name, "SKILL.md"), "utf8");
    expect(skill).toMatch(new RegExp(`^---\\nname: ${name}\\ndescription: .+\\n---\\n`));
    const headings = skill.split("\n").filter((l) => l.startsWith("## "));
    expect(headings).toEqual(["## When to use", "## Gates", "## Steps", "## Exit criterion", "## End"]);
    expect(skill).toContain("workflow-rules.md");
    expect(skill.slice(skill.indexOf("## End"))).toMatch(/Wayfinder.*next-session prompt/s);
    expect(skill).not.toMatch(/docs\/workflow\//);
  });
});

describe("setup creates the docs layout of ADR 0028", () => {
  it("a blank project gets the ten folders, their READMEs and docs/README.md, and a second run changes nothing", () => {
    const root = blank();
    setup(root);
    for (const kind of ["tickets", "findings", "adr", "rfcs", "prds", "brainstorms", "discussions", "issues", "workflow", "agents"]) {
      expect(read(root, `docs/${kind}/README.md`).trim().split("\n"), kind).toHaveLength(3);
    }
    expect(existsSync(join(root, "docs", "findings", "archived"))).toBe(true);
    expect(read(root, "docs/README.md").length).toBeGreaterThan(0);
    const tree = fileTree(root);
    setup(root);
    expect(fileTree(root)).toEqual(tree);
  });

  it("C-2: in the old layout setup skips the docs skeleton with a WARN naming the migration, and the rest proceeds", () => {
    const root = blank();
    try {
      mkdirSync(join(root, "docs/T-1"), { recursive: true });
      writeFileSync(join(root, "docs/T-1/INDEX.md"), "# T-1\n");
      const result = setup(root);
      expect(result.report).toContain("WARN docs: skeleton not created");
      expect(result.report).toContain("maestro docs migrate --dry-run");
      expect(existsSync(join(root, "docs/tickets"))).toBe(false);
      expect(existsSync(join(root, "docs/findings"))).toBe(false);
      expect(existsSync(join(root, "docs/README.md"))).toBe(false);
      expect(existsSync(join(root, ".maestro/config.yaml"))).toBe(true);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
