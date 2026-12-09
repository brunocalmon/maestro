/**
 * What `ticket check` (step S1) and `doctor` read of the docs root (ADR 0028):
 * the old layout, and what lies outside the ten kinds. Read only.
 */
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { git } from "../task/shell.js";
import { acceptedNames, FINDINGS_PARTS, MIGRATE_HINT, ROOT_FILE, TEMPLATE_DIR, type DocsSettings } from "./layout.js";

const entries = (dir: string): string[] => {
  try {
    return readdirSync(dir).sort();
  } catch {
    return [];
  }
};

/** Ticket folders of the old layout: `<docs.root>/<ticket>/` holding an INDEX.md, the name a whole match of the pattern. */
export function oldLayoutTickets(top: string, docs: DocsSettings, pattern: RegExp): string[] {
  const whole = new RegExp(`^(?:${pattern.source})$`, pattern.flags.replace(/[gy]/g, ""));
  return entries(join(top, docs.root)).filter((name) => whole.test(name) && existsSync(join(top, docs.root, name, "INDEX.md")));
}

/** What shows the old layout: ticket folders, the template at the docs root, findings tracked at the repository root. */
export function oldLayoutFound(top: string, docs: DocsSettings, pattern: RegExp): string[] {
  const found = oldLayoutTickets(top, docs, pattern).map((n) => `${docs.root}/${n}/`);
  if (existsSync(join(top, docs.root, TEMPLATE_DIR, "INDEX.md"))) found.push(`${docs.root}/${TEMPLATE_DIR}/`);
  const tracked = git(top, "ls-files", "--", ...FINDINGS_PARTS.map((part) => `findings/${part}`));
  if (tracked.status === 0 && tracked.stdout !== "") found.push("findings/");
  return found;
}

/** The text of the FAIL for the old layout, naming the folders found and the command. */
export const oldLayoutFail = (docs: DocsSettings, found: readonly string[]): string =>
  `old layout found (${found.map((n) => `${docs.root}/${n}/`).join(", ")}); ${MIGRATE_HINT}`;

/** What is outside the layout, as paths relative to the working tree: a folder or file at the docs root that is not a kind or `README.md`, and a tracked `findings/` at the repository root. */
export function outsideLayout(top: string, docs: DocsSettings, skip: readonly string[] = []): string[] {
  const accepted = acceptedNames(docs);
  const out: string[] = [];
  for (const name of entries(join(top, docs.root))) {
    if (accepted.includes(name) || name === ROOT_FILE || skip.includes(name)) continue;
    let folder = false;
    try {
      folder = statSync(join(top, docs.root, name)).isDirectory();
    } catch {
      /* a broken link is a loose entry */
    }
    out.push(`${docs.root}/${name}${folder ? "/" : ""}`);
  }
  const tracked = git(top, "ls-files", "--", "findings");
  if (tracked.status === 0 && tracked.stdout !== "") out.push("findings/");
  return out;
}
