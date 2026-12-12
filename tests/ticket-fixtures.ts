import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { formatTicket } from "../src/ticket/command";
import { git, makeTaskRepo, type TaskRepo } from "./task-fixtures";

export const ID = "TKT-1";
export const HEADER = "# Cache of LOGBOOK.md. Written only by `maestro ticket progress set`; never edit by hand.";
export const BEGIN = "<!-- maestro:next-session:begin -->";
export const END = "<!-- maestro:next-session:end -->";

export interface Entry {
  phase: number;
  category: string;
  status: string;
}

/** Today's local date, written independently of the code under test. */
export function today(): string {
  const d = new Date();
  const p = (n: number): string => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** The exact PROGRESS.yaml of the ADR. */
export function progressText(id: string, entries: readonly Entry[], updated = "2026-01-02"): string {
  const body = entries.length === 0 ? ["entries: []"] : ["entries:", ...entries.flatMap((e) => [`  - phase: ${e.phase}`, `    category: ${e.category}`, `    status: ${e.status}`])];
  return [HEADER, `ticket: ${id}`, `updated: ${updated}`, ...body, ""].join("\n");
}

/** The exact NEXT-SESSION.md that `init` writes, with `block` between the markers. */
export function nextSessionText(id: string, block: readonly string[] = [], updated = "2026-01-02"): string {
  return [
    "---", `ticket: ${id}`, "mode: full", `updated: ${updated}`, "---", "", `# Next session — ${id}`, "",
    "The maestro writes the prompt for the next session between the two markers",
    "below, as plain text, and replaces the whole block each time. `maestro ticket",
    "status` copies it verbatim.", "", BEGIN, ...block, END, "",
  ].join("\n");
}

const TEMPLATES = join(__dirname, "..", "resources", "templates");

/** The pages of a ticket that `INDEX.md` links, as the delivered template does. */
export const PAGES = [
  "OVERVIEW.md", "REQUIREMENTS.md", "ARCHITECTURE.md", "METHODOLOGY.md", "adr/000-index.md", "QUESTIONS.md",
  "FINDINGS.md", "REFERENCES.md", "LOGBOOK.md", "AUDIT.md", "delegations/000-README.md", "NEXT-SESSION.md",
];

export const indexText = (id: string, mode = "full", status = "IMPLEMENTING"): string =>
  `---\nticket: ${id}\nmode: ${mode}\nstatus: ${status}\nupdated: 2026-01-01\n---\n\n# ${id} - a title\n\n${PAGES.map((p) => `- [${p}](${p})`).join("\n")}\n`;

/** A real project clone (with origin) whose `main` also holds the delivered `docs/_template/`. */
export function makeTicketRepo(): TaskRepo {
  const repo = makeTaskRepo();
  cpSync(TEMPLATES, join(repo.project, "docs", "tickets", "_template"), { recursive: true });
  git(repo.project, "add", ".");
  git(repo.project, "commit", "-m", "template");
  git(repo.project, "push", "origin", "main");
  return repo;
}

export interface Seed {
  id?: string;
  mode?: string;
  /** DRAFT by default: a later status needs an approved round in AUDIT.md (ADR 0030). */
  status?: string;
  entries?: Entry[];
  /** Lines between the markers of NEXT-SESSION.md. */
  block?: string[];
  /** Whole-file overrides; null leaves the file out. */
  index?: string | null;
  logbook?: string | null;
  progress?: string | null;
  nextSession?: string | null;
}

/** Writes `docs/<id>/` with every page of the template, a scope that holds the whole project, and commits it, so the tree stays clean. Returns the folder. */
export function seedTicket(repo: TaskRepo, s: Seed = {}): string {
  const id = s.id ?? ID;
  const dir = join(repo.project, "docs", "tickets", id);
  mkdirSync(dir, { recursive: true });
  cpSync(TEMPLATES, dir, { recursive: true, force: false, filter: (src) => !src.endsWith("0001-decision-template.md") });
  writeFileSync(join(dir, "OVERVIEW.md"), "# Overview\n\n## Scope\n\n- `**`\n");
  const put = (name: string, text: string | null | undefined): void => {
    if (text === null) rmSync(join(dir, name), { force: true });
    else if (text !== undefined) writeFileSync(join(dir, name), text);
  };
  put("INDEX.md", s.index === undefined ? indexText(id, s.mode, s.status ?? "DRAFT") : s.index);
  put("LOGBOOK.md", s.logbook === undefined ? "# Logbook\n\n## 2026-01-01 - Phase 1: start\n\nwork\n- Records: none: fixture\n" : s.logbook);
  put("PROGRESS.yaml", s.progress === undefined ? progressText(id, s.entries ?? []) : s.progress);
  put("NEXT-SESSION.md", s.nextSession === undefined ? nextSessionText(id, s.block) : s.nextSession);
  git(repo.project, "add", ".");
  git(repo.project, "commit", "-m", `seed ${id}`);
  return dir;
}

export const ticket = (cwd: string, ...args: string[]) => formatTicket(args, cwd);
export const outLines = (r: { output: string }): string[] => r.output.split("\n");
