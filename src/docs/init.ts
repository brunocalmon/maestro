import { accessSync, constants, copyFileSync, lstatSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { readWorkflow } from "../config/workflow.js";
import { createsInside } from "../setup/write-rule.js";
import { filesUnder, RESOURCES } from "../setup/templates.js";
import { fail, git, ok, runSteps, type Outcome, type Step } from "../task/shell.js";
import { FINDINGS_PARTS, KINDS, kindFolder, MIGRATE_HINT, ROOT_FILE, templateFolder, type DocsSettings, type Kind } from "./layout.js";
import { oldLayoutFound } from "./scan.js";

/** The three lines of each kind's README: what it is, who writes it, its format (ADR 0028, Q66). */
const READMES: Record<Kind, readonly [string, string, string]> = {
  tickets: [
    "What: one folder per ticket (INDEX.md, LOGBOOK.md, delegations/, ...), plus _template/, the template a new ticket is copied from.",
    "Who writes it: the maestro, with `maestro ticket init` and the ticket skills; subagents write only their delegation records.",
    "Format: <ticket>/ named by workflow.ticket.pattern; the files of the ticket template.",
  ],
  findings: [
    "What: findings the work discovered (internal: this project; external: other tools); archived/ holds the fixed and accepted ones.",
    "Who writes it: the maestro, one file per finding; archived when fixed and accepted.",
    "Format: FIND-<INT|EXT>-<nnn>-<slug>.md with a table of fields.",
  ],
  adr: [
    "What: architecture decision records, one decision per file, one number series for the whole project.",
    "Who writes it: the maestro, after the human decides; accepted only by the human.",
    "Format: NNNN-<slug>.md with the six fields of the ADR template.",
  ],
  rfcs: [
    "What: proposals open for comment before they become a decision.",
    "Who writes it: whoever proposes the change; the maestro records the outcome as an ADR.",
    "Format: <slug>.md with problem, proposal, alternatives and open questions.",
  ],
  prds: [
    "What: product requirement documents: the problem, the users and what done means.",
    "Who writes it: the human with the maestro, before a ticket is opened.",
    "Format: <slug>.md with problem, users, requirements and out of scope.",
  ],
  brainstorms: [
    "What: raw exploration of an idea, not yet a proposal.",
    "Who writes it: the human or the maestro; nothing here is a decision.",
    "Format: <date>-<slug>.md, free text.",
  ],
  discussions: [
    "What: records of a discussion that led to no ADR but is worth keeping.",
    "Who writes it: the maestro, from the conversation with the human.",
    "Format: <date>-<slug>.md with the question, the positions and the outcome.",
  ],
  issues: [
    "What: issues and defects tracked in the repository (the tracker is still the source of truth).",
    "Who writes it: the maestro or the human, one file per issue.",
    "Format: <number-or-slug>.md with a title, the evidence and the state.",
  ],
  workflow: [
    "What: the documents that describe how the workflow and its tool behave (commands, spec, enforcement).",
    "Who writes it: the maestro, when the tool changes.",
    "Format: <topic>.md, one topic per file.",
  ],
  agents: [
    "What: the documents the agents of this project read: issue tracker, triage labels, domain docs.",
    "Who writes it: the human, with the maestro, at setup.",
    "Format: <topic>.md, short and operational.",
  ],
};

const readme = (lines: readonly string[]): string => `${lines.join("\n")}\n`;

const INDEX_README = readme([
  "What: the documentation wiki of this project, one folder per kind of document and nothing else at this level.",
  "Who writes it: `maestro docs init` creates the folders and this file; the maestro and the human write inside the folders.",
  `Format: ${KINDS.join(", ")}; each folder has a README.md of three lines.`,
]);

/** The files `docs init` can create, by path relative to the working tree, each with the bytes it writes: the README of each kind and of the root, and the ticket template. */
export function skeletonContents(docs: DocsSettings): Map<string, Buffer> {
  const template = templateFolder(docs.root);
  const source = join(RESOURCES, "templates");
  return new Map<string, Buffer>([
    ...KINDS.map((kind) => [`${kindFolder(docs, kind)}/${ROOT_FILE}`, Buffer.from(readme(READMES[kind]))] as const),
    [`${docs.root}/${ROOT_FILE}`, Buffer.from(INDEX_README)],
    ...filesUnder(source).map((file) => [`${template}/${file}`, readFileSync(join(source, file))] as const),
  ]);
}

/** The paths of `skeletonContents`. */
export const skeletonFiles = (docs: DocsSettings): string[] => [...skeletonContents(docs).keys()];

/** True when anything is at `path`, a dangling symlink included. */
function taken(path: string): boolean {
  try {
    lstatSync(path);
    return true;
  } catch {
    return false;
  }
}
const isFolder = (path: string): boolean => {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
};

interface Plan {
  kind: Kind;
  /** Relative to the working tree. */
  folder: string;
  parts: readonly string[];
}

/**
 * Creates the missing tree under the docs root of the working tree `top`, never overwriting or editing an existing
 * file. Every check runs before any write: a path that is a file where a folder is needed is a FAIL and nothing is created.
 * Does not require git, so `setup` can call it; the command checks the git tree first (D1).
 */
export function createLayout(top: string, docs: DocsSettings): Outcome {
  const plans: Plan[] = KINDS.map((kind) => ({ kind, folder: kindFolder(docs, kind), parts: kind === "findings" ? FINDINGS_PARTS : [] }));
  const template = templateFolder(docs.root);
  const wanted = [docs.root, ...plans.flatMap((p) => [p.folder, ...p.parts.map((x) => `${p.folder}/${x}`)]), template];
  const blocker = wanted.find((rel) => taken(join(top, rel)) && !isFolder(join(top, rel)));
  if (blocker !== undefined) return { output: `FAIL D2 ${blocker} exists and is not a folder; nothing was created`, exitCode: 1 };

  const unwritable = unwritableAncestor(top, docs.root);
  if (unwritable !== null) return { output: `FAIL D2 ${unwritable} is not writable; nothing was created`, exitCode: 1 };

  const created: string[] = [];
  const writeIfAbsent = (rel: string, text: string): boolean => {
    const path = join(top, rel);
    if (taken(path)) return false;
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text, { flag: "wx" });
    created.push(rel);
    return true;
  };
  const steps: (() => Step)[] = [];
  for (const { kind, folder, parts } of plans) {
    steps.push(() => {
      const existed = isFolder(join(top, folder));
      mkdirSync(join(top, folder), { recursive: true });
      if (!existed) created.push(`${folder}/`);
      for (const part of parts) {
        const partExisted = isFolder(join(top, folder, part));
        mkdirSync(join(top, folder, part), { recursive: true });
        if (!partExisted) created.push(`${folder}/${part}/`);
      }
      const wrote = writeIfAbsent(`${folder}/${ROOT_FILE}`, readme(READMES[kind]));
      if (!existed) return ok("D2", `created ${folder}/ with ${ROOT_FILE}`);
      return ok("D2", wrote ? `${folder}/ already present; created ${ROOT_FILE}` : `${folder}/ already present`);
    });
  }
  steps.push(() => {
    const copied: string[] = [];
    let outside = 0;
    const source = join(RESOURCES, "templates");
    for (const file of filesUnder(source)) {
      const to = join(top, template, file);
      if (taken(to)) continue;
      if (!createsInside(top, `${template}/${file}`)) { outside++; continue; }
      mkdirSync(dirname(to), { recursive: true });
      copyFileSync(join(source, file), to, constants.COPYFILE_EXCL);
      copied.push(file);
      created.push(`${template}/${file}`);
    }
    if (outside > 0) return ok("D3", `${template}/: ${outside} template files not written, the folder resolves outside the project`);
    return ok("D3", copied.length === 0 ? `${template}/ already present` : `${template}/ from the shipped ticket template (${copied.length} files)`);
  });
  steps.push(() => {
    const wrote = writeIfAbsent(`${docs.root}/${ROOT_FILE}`, INDEX_README);
    return ok("D4", wrote ? `created ${docs.root}/${ROOT_FILE}` : `${docs.root}/${ROOT_FILE} already present`);
  });
  try {
    return runSteps(steps);
  } catch (error) {
    return { output: `FAIL D2 could not create the layout: ${(error as Error).message}; already created: ${created.length === 0 ? "nothing" : created.join(", ")}; rerun \`maestro docs init\` after fixing the permission`, exitCode: 1 };
  }
}

/** The first folder, from the docs root up, that exists and cannot be written to; null when the tree can be created. */
function unwritableAncestor(top: string, docsRoot: string): string | null {
  const parts = docsRoot.split("/").filter((x) => x !== "");
  for (let n = parts.length; n >= 0; n--) {
    const rel = parts.slice(0, n).join("/");
    const abs = join(top, rel);
    if (!isFolder(abs)) continue;
    try {
      accessSync(abs, constants.W_OK);
      return null;
    } catch {
      return rel === "" ? "." : rel;
    }
  }
  return null;
}

/** The text that blocks `docs init` and `setup` in the old layout (a new skeleton would collide with `docs migrate`), or null. */
export function oldLayoutBlock(top: string): string | null {
  const settings = readWorkflow(top).settings;
  const found = oldLayoutFound(top, settings.docs, new RegExp(settings.ticket.pattern));
  return found.length === 0 ? null : `old layout found (${found.join(", ")}); creating the new skeleton now would block the migration; ${MIGRATE_HINT} first`;
}

/** `maestro docs init`: D1 resolves the git tree and the docs root; D2-D4 create what is missing. */
export function initDocs(cwd: string): Outcome {
  const top = git(cwd, "rev-parse", "--show-toplevel");
  if (top.status !== 0 || top.stdout === "") return { output: "FAIL D1 not inside a git working tree; run maestro docs init from the project", exitCode: 1 };
  const blocked = oldLayoutBlock(top.stdout);
  if (blocked !== null) return { output: `FAIL D1 ${blocked}`, exitCode: 1 };
  const { docs } = readWorkflow(top.stdout).settings;
  const result = createLayout(top.stdout, docs);
  if (result.exitCode !== 0) return result;
  return { output: `OK D1 docs root ${docs.root}/ in ${top.stdout}\n${result.output}`, exitCode: 0 };
}
