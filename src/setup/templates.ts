import { constants, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { computeChecksum } from "../extensions/anchor.js";
import { readWorkflow } from "../config/workflow.js";
import { templateFolder } from "../docs/layout.js";
import { oldLayoutFound } from "../docs/scan.js";
import type { TemplateRecordEntry } from "./record.js";

/** The package root, to find the shipped resources — not the target project's. */
export const RESOURCES = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "resources");

/** Shipped directory → directory it is delivered to in the project; the ticket template follows `workflow.docs.root` (ADR 0028). */
const deliveries = (docsRoot: string) => [
  { source: "templates", target: templateFolder(docsRoot) },
  { source: "how-to", target: "how-to" },
  // Workflow skills are the person's to adapt, so they follow this policy and
  // not the always-rewritten one of `BUNDLED_SKILLS`.
  ...["delegate", "ticket-analyze", "ticket-init", "ticket-tdd", "ticket-verify"].map((name) => ({
    source: `skills/${name}`,
    target: `.claude/skills/${name}`,
  })),
];

export interface DeliverTemplatesResult {
  written: string[];
  /** What the install record should carry from now on. */
  records: TemplateRecordEntry[];
}

export const filesUnder = (dir: string, prefix = ""): string[] =>
  readdirSync(join(dir, prefix), { withFileTypes: true }).flatMap((e) => {
    const rel = prefix ? `${prefix}/${e.name}` : e.name;
    return e.isDirectory() ? filesUnder(dir, rel) : [rel];
  });

/**
 * Writes the documentation templates, runbooks and workflow skills that are absent.
 *
 * Never overwrites: a file already there belongs to the person, the same
 * policy as `seedAgentDefaults`. A recorded checksum is only replaced when
 * the file is written again, so an edit stays visible to `doctor`. A file
 * identical to the shipped one is recorded even if this run didn't write it,
 * which covers a clone that has the files but no install record.
 */
export function deliverTemplates(root: string, known: readonly TemplateRecordEntry[] = []): DeliverTemplatesResult {
  const checksums = new Map(known.map((t) => [t.path, t.checksum]));
  const written: string[] = [];

  const { docs, ticket } = readWorkflow(root).settings;
  // In the old layout the ticket template would land where `docs migrate` must move the old one: it waits for the migration.
  const oldLayout = oldLayoutFound(root, docs, new RegExp(ticket.pattern)).length > 0;
  for (const { source, target } of deliveries(docs.root)) {
    if (oldLayout && source === "templates") continue;
    for (const file of filesUnder(join(RESOURCES, source))) {
      const from = join(RESOURCES, source, file);
      const path = `${target}/${file}`;
      const to = join(root, path);
      const shipped = computeChecksum(readFileSync(from, "utf8"));
      if (!existsSync(to)) {
        mkdirSync(dirname(to), { recursive: true });
        // Exclusive: never writes through a dangling symlink.
        copyFileSync(from, to, constants.COPYFILE_EXCL);
        written.push(path);
        checksums.set(path, shipped);
      } else if (!checksums.has(path) && computeChecksum(readFileSync(to, "utf8")) === shipped) {
        checksums.set(path, shipped);
      }
    }
  }

  const records = [...checksums].map(([path, checksum]) => ({ path, checksum })).sort((a, b) => a.path.localeCompare(b.path));
  return { written, records };
}
