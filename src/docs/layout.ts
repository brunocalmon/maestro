import { join } from "node:path";

/** The fixed set of kinds at the root of the docs root (ADR 0028, Q66): a new kind enters by ADR, not by config. */
export const KINDS = ["tickets", "findings", "adr", "rfcs", "prds", "brainstorms", "discussions", "issues", "workflow", "agents"] as const;
export type Kind = (typeof KINDS)[number];

/** The one file allowed at the root of the docs root. */
export const ROOT_FILE = "README.md";
/** The ticket template, inside `tickets/`. */
export const TEMPLATE_DIR = "_template";
/** `findings/` is subdivided like this (Q65). */
export const FINDINGS_PARTS = ["internal", "external", "archived"] as const;

export interface DocsSettings {
  root: string;
  adr: string;
}

/** The folder of a kind, relative to the git working tree: `docs.adr` for `adr`, `<docs.root>/<kind>` otherwise. */
export const kindFolder = (docs: DocsSettings, kind: Kind): string => (kind === "adr" ? docs.adr : `${docs.root}/${kind}`);

/** The ticket folder, relative to the working tree: `<docs.root>/tickets/<ticket>`. */
export const ticketFolder = (docsRoot: string, ticket: string): string => `${docsRoot}/tickets/${ticket}`;
/** The same, absolute. */
export const ticketPath = (top: string, docsRoot: string, ticket: string): string => join(top, docsRoot, "tickets", ticket);
/** The ticket template folder, relative to the working tree. */
export const templateFolder = (docsRoot: string): string => `${docsRoot}/tickets/${TEMPLATE_DIR}`;

/** What to say when the ticket is not at its place but the old layout has it (the command arrives with ADR 0028 slice 2). */
export const MIGRATE_HINT = "run `maestro docs migrate --dry-run`";
export const oldLayoutHint = (docsRoot: string, ticket: string): string =>
  `the ticket is in the old layout (${docsRoot}/${ticket}/); ${MIGRATE_HINT}`;

/** The ten kinds, as one sentence for a refusal. */
export const KINDS_TEXT = KINDS.join(", ");

/** The names accepted directly under the docs root: the ten kinds and the first segment of `docs.adr` when it lies inside the docs root. */
export function acceptedNames(docs: DocsSettings): string[] {
  const inside = docs.adr.startsWith(`${docs.root}/`) ? [docs.adr.slice(docs.root.length + 1).split("/")[0]!] : [];
  return [...KINDS, ...inside];
}
