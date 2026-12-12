/**
 * `maestro docs new` and `maestro docs status` (ADR 0028): the records of the wiki kinds, created with one header,
 * and how many documents each kind holds.
 */
import { lstatSync, readdirSync, statSync, writeFileSync, type Dirent } from "node:fs";
import { userInfo } from "node:os";
import { join } from "node:path";
import { parse } from "yaml";
import { readWorkflow } from "../config/workflow.js";
import { fail, git, ok, runSteps, type Outcome, type Step } from "../task/shell.js";
import { FINDINGS_PARTS, KINDS, kindFolder, ROOT_FILE, TEMPLATE_DIR, ticketFolder, ticketPath, oldLayoutHint, type Kind } from "./layout.js";

interface RecordShape {
  kind: Kind;
  /** The file name starts with the date of the day. */
  dated: boolean;
  /** The sections the README of the folder names; none means free text. */
  sections: readonly string[];
}

/** What `docs new` can create: one entry per kind it writes (see the README of each folder). */
export const RECORDS = {
  brainstorm: { kind: "brainstorms", dated: true, sections: [] },
  discussion: { kind: "discussions", dated: true, sections: ["Question", "Positions", "Outcome"] },
  rfc: { kind: "rfcs", dated: false, sections: ["Problem", "Proposal", "Alternatives", "Open questions"] },
  prd: { kind: "prds", dated: false, sections: ["Problem", "Users", "Requirements", "Out of scope"] },
  issue: { kind: "issues", dated: false, sections: ["Evidence", "State"] },
} as const satisfies { [name: string]: RecordShape };
export type RecordName = keyof typeof RECORDS;

export const isRecordName = (name: string): name is RecordName => Object.hasOwn(RECORDS, name);
/** A slug names a file inside its folder and nothing else. */
export const isSlug = (slug: string): boolean => /^[a-z0-9-]+$/.test(slug);

const isFolder = (path: string): boolean => {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
};

const slugOf = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Who writes a record: a slug of `git config user.name`, else of the system login; never the e-mail. */
function authorOf(top: string): string | null {
  const name = slugOf(git(top, "config", "user.name").stdout);
  if (name !== "") return name;
  try {
    return slugOf(userInfo().username) || null;
  } catch {
    return null;
  }
}

const localDate = (now: Date): string => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

/** A YAML value that reads back as this very string (a name such as `123` or `true` is quoted). */
const scalar = (value: string): string => {
  try {
    if (parse(value) === value) return value;
  } catch {
    /* not plain YAML: quoted */
  }
  return JSON.stringify(value);
};

function textOf(slug: string, sections: readonly string[], author: string, date: string, ticket: string | undefined): string {
  const words = slug.replace(/-+/g, " ").trim() || slug;
  const header = [
    "---",
    `author: ${scalar(author)}`,
    `participants: [${scalar(author)}]`,
    `date: ${date}`,
    ticket === undefined ? "ticket:" : `ticket: ${scalar(ticket)}`,
    "status: open",
    "origin:",
    "---",
  ];
  const body = [`# ${words.charAt(0).toUpperCase()}${words.slice(1)}`, ...sections.map((s) => `## ${s}`)];
  return `${header.join("\n")}\n\n${body.join("\n\n")}\n`;
}

/** `maestro docs new`: N1 git tree, N2 kind folder, N3 the ticket (with --ticket), N4 author, N5 the file, never over another. */
export function newDoc(cwd: string, name: RecordName, slug: string, ticket: string | undefined): Outcome {
  const run = git(cwd, "rev-parse", "--show-toplevel");
  if (run.status !== 0 || run.stdout === "") return { output: "FAIL N1 not inside a git working tree; run maestro docs new from the project", exitCode: 1 };
  const top = run.stdout;
  const settings = readWorkflow(top).settings;
  const { docs } = settings;
  const record: RecordShape = RECORDS[name];
  const folder = kindFolder(docs, record.kind);
  const date = localDate(new Date());
  const file = `${folder}/${record.dated ? `${date}-` : ""}${slug}.md`;
  let author = "";
  const steps: (() => Step)[] = [
    () => ok("N1", `docs root ${docs.root}/ in ${top}`),
    () => (isFolder(join(top, folder)) ? ok("N2", `${folder}/ exists`) : fail("N2", `${folder}/ does not exist; run \`maestro docs init\``)),
  ];
  if (ticket !== undefined)
    steps.push(() => {
      const single = ticket !== "" && ticket !== "." && ticket !== ".." && ticket !== TEMPLATE_DIR && !/[/\\]/.test(ticket);
      if (single && isFolder(ticketPath(top, docs.root, ticket))) return ok("N3", `ticket ${ticketFolder(docs.root, ticket)}/`);
      if (single && isFolder(join(top, docs.root, ticket)) && new RegExp(`^(?:${settings.ticket.pattern})$`).test(ticket)) return fail("N3", oldLayoutHint(docs.root, ticket));
      return fail("N3", `unknown ticket "${ticket}": there is no such folder in ${docs.root}/tickets/; nothing was written`);
    });
  steps.push(
    () => {
      const found = authorOf(top);
      if (found === null) return fail("N4", "no author: set git config user.name");
      author = found;
      return ok("N4", `author ${author}`);
    },
    () => {
      try {
        writeFileSync(join(top, file), textOf(slug, record.sections, author, date, ticket), { flag: "wx" });
      } catch (error) {
        const taken = (error as NodeJS.ErrnoException).code === "EEXIST";
        return fail("N5", taken ? `${file} already exists; nothing was written` : `could not write ${file}: ${(error as Error).message}`);
      }
      return ok("N5", `created ${file}`);
    },
  );
  return runSteps(steps);
}

const entries = (dir: string): Dirent[] => {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
};
/** The `*.md` files directly in `dir`, the README aside. */
const documents = (dir: string): number => entries(dir).filter((e) => !e.isDirectory() && e.name.endsWith(".md") && e.name !== ROOT_FILE).length;

const exists = (path: string): boolean => {
  try {
    lstatSync(path);
    return true;
  } catch {
    return false;
  }
};

/** `maestro docs status`: S1 git tree, S2 one line per kind. Read only. */
export function docsStatus(cwd: string): Outcome {
  const run = git(cwd, "rev-parse", "--show-toplevel");
  if (run.status !== 0 || run.stdout === "") return { output: "FAIL S1 not inside a git working tree; run maestro docs status from the project", exitCode: 1 };
  const top = run.stdout;
  const { docs } = readWorkflow(top).settings;
  const count = (kind: Kind): number => {
    const dir = join(top, kindFolder(docs, kind));
    // a ticket is a folder; a finding is a file of one of the three parts
    if (kind === "tickets") return entries(dir).filter((e) => e.isDirectory() && e.name !== TEMPLATE_DIR && !e.name.startsWith(".")).length;
    if (kind === "findings") return FINDINGS_PARTS.reduce((sum, part) => sum + documents(join(dir, part)), 0);
    return documents(dir);
  };
  const lines = KINDS.map((kind) => {
    const n = count(kind);
    const mark = n > 0 ? "" : exists(join(top, kindFolder(docs, kind))) ? " (empty)" : " (empty, no folder: run `maestro docs init`)";
    return ok("S2", `${kind}: ${n} ${n === 1 ? "document" : "documents"}${mark}`).line;
  });
  return { output: [ok("S1", `docs root ${docs.root}/ in ${top}`).line, ...lines].join("\n"), exitCode: 0 };
}
