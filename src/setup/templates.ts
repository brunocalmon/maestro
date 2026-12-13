import { constants, copyFileSync, lstatSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { computeChecksum } from "../extensions/anchor.js";
import { readWorkflow } from "../config/workflow.js";
import { templateFolder } from "../docs/layout.js";
import { oldLayoutFound } from "../docs/scan.js";
import type { TemplateRecordEntry } from "./record.js";
import { containsSymlink, createsInside, linkInPath, present, sameRealFolder } from "./write-rule.js";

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
  /** Replaced by the shipped text: recorded and never edited. */
  refreshed: string[];
  /** Differ from the shipped text and are not ours to write. */
  kept: string[];
  /** What the install record should carry from now on. */
  records: TemplateRecordEntry[];
}

export const filesUnder = (dir: string, prefix = ""): string[] =>
  readdirSync(join(dir, prefix), { withFileTypes: true }).flatMap((e) => {
    const rel = prefix ? `${prefix}/${e.name}` : e.name;
    return e.isDirectory() ? filesUnder(dir, rel) : [rel];
  });

/** A skill the projection fills from `.agents/skills`: a copyable folder that is not the destination itself (ADR 0033). */
function hasProjectionSource(root: string, target: string): boolean {
  if (!target.startsWith(".claude/skills/")) return false;
  const source = join(root, ".agents", "skills", target.slice(".claude/skills/".length));
  if (!present(source) || !lstatSync(source).isDirectory() || containsSymlink(source)) return false;
  return !sameRealFolder(source, join(root, target));
}

const fileChecksum = (path: string): string | null => {
  try {
    return statSync(path).isFile() ? computeChecksum(readFileSync(path, "utf8")) : null;
  } catch {
    return null;
  }
};

/**
 * Writes the documentation templates, runbooks and workflow skills that are
 * absent, and replaces those that are recorded and were never edited (ADR 0033).
 *
 * Anything else that differs belongs to the person: left byte for byte and
 * listed, its record entry unchanged, so the edit stays visible to `doctor`.
 * A file identical to the shipped one is recorded even if this run didn't
 * write it, which covers a clone that has the files but no install record.
 */
export function deliverTemplates(root: string, known: readonly TemplateRecordEntry[] = []): DeliverTemplatesResult {
  const checksums = new Map(known.map((t) => [t.path, t.checksum]));
  const written: string[] = [];
  const refreshed: string[] = [];
  const kept: string[] = [];

  const { docs, ticket } = readWorkflow(root).settings;
  // In the old layout the ticket template would land where `docs migrate` must move the old one: it waits for the migration.
  const oldLayout = oldLayoutFound(root, docs, new RegExp(ticket.pattern)).length > 0;
  for (const { source, target } of deliveries(docs.root)) {
    if (oldLayout && source === "templates") continue;
    if (hasProjectionSource(root, target)) {
      kept.push(target);
      continue;
    }
    for (const file of filesUnder(join(RESOURCES, source))) {
      const from = join(RESOURCES, source, file);
      const path = `${target}/${file}`;
      const to = join(root, path);
      const shipped = computeChecksum(readFileSync(from, "utf8"));
      if (!present(to)) {
        if (!createsInside(root, path)) {
          kept.push(path);
          continue;
        }
        mkdirSync(dirname(to), { recursive: true });
        // Exclusive: never writes through a dangling symlink.
        copyFileSync(from, to, constants.COPYFILE_EXCL);
        written.push(path);
        checksums.set(path, shipped);
        continue;
      }
      const current = fileChecksum(to);
      if (current === shipped) {
        checksums.set(path, shipped);
      } else if (current !== null && current === checksums.get(path) && !linkInPath(root, path)) {
        try {
          copyFileSync(from, to);
        } catch {
          // A read-only file: reported with the others, and the run goes on.
          kept.push(path);
          continue;
        }
        refreshed.push(path);
        checksums.set(path, shipped);
      } else {
        kept.push(path);
      }
    }
  }

  const records = [...checksums].map(([path, checksum]) => ({ path, checksum })).sort((a, b) => a.path.localeCompare(b.path));
  return { written, refreshed, kept, records };
}
