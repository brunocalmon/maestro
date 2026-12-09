import type { Outcome } from "../task/shell.js";
import { initDocs } from "./init.js";
import { migrateDocs } from "./migrate.js";

export const USAGE_DOCS_INIT =
  "usage: maestro docs init\n\n" +
  "Creates what is missing of the docs layout under workflow.docs.root (default docs): tickets, findings (internal, external,\n" +
  "archived), adr (workflow.docs.adr), rfcs, prds, brainstorms, discussions, issues, workflow, agents, each with a 3-line\n" +
  "README, tickets/_template/ from the shipped ticket template and README.md as the index. Steps D1-D4. It never overwrites or\n" +
  "edits an existing file, creates no ticket and moves nothing. Exit codes: 0 every step OK; 1 a FAIL (nothing half-created); 2 usage.";
export const USAGE_DOCS_MIGRATE =
  "usage: maestro docs migrate [--dry-run]\n\n" +
  "Moves an old docs tree into the layout with `git mv`: ticket folders (a folder at the root of workflow.docs.root that\n" +
  "matches workflow.ticket.pattern and holds an INDEX.md) into tickets/, _template/ into tickets/_template/, and the findings/\n" +
  "folder at the repository root into <docs.root>/findings/; then rewrites the paths and the relative links that cite them in\n" +
  "*.md, *.yaml and *.yml under the docs root, AGENTS.md, CLAUDE.md and .maestro/, and runs `docs init` for the kinds still\n" +
  "missing. Steps M1-M8. Refuses, moving nothing: a dirty working tree, a destination that holds other content, a folder at\n" +
  "the root that is neither a kind nor a ticket, a ticket-pattern folder without INDEX.md. --dry-run writes and moves nothing\n" +
  "and prints the plan with the DRY prefix. It never commits. Exit codes: 0 migrated, already migrated or a clean dry run;\n" +
  "1 a refusal or a FAIL; 2 usage.";
export const USAGE_DOCS =
  "usage: maestro docs <init|migrate> ...\n\n" +
  "  init      Create the missing folders of the docs layout, each with its README.\n" +
  "  migrate   Move an old docs tree into the layout with git mv (--dry-run to see the plan).\n\n" +
  "Run `maestro docs <subcommand> --help` for the full usage.";

const isHelp = (a: string): boolean => a === "--help" || a === "-h";

/** `maestro docs`: strict, an unknown flag, a flag without a value or an unknown subcommand is a usage error. */
export function formatDocs(args: readonly string[]): Outcome {
  const [sub, ...rest] = args;
  if (sub === undefined) return { output: USAGE_DOCS, exitCode: 2 };
  if (isHelp(sub)) return { output: USAGE_DOCS, exitCode: 0 };
  if (sub === "migrate") {
    if (rest.some(isHelp)) return { output: USAGE_DOCS_MIGRATE, exitCode: 0 };
    const unknown = rest.find((a) => a !== "--dry-run");
    if (unknown !== undefined) return { output: `${USAGE_DOCS_MIGRATE}\n\nunrecognized: ${unknown}`, exitCode: 2 };
    return migrateDocs(process.cwd(), rest.length > 0);
  }
  if (sub !== "init") return { output: `${USAGE_DOCS}\n\nunrecognized subcommand: ${sub}`, exitCode: 2 };
  if (rest.some(isHelp)) return { output: USAGE_DOCS_INIT, exitCode: 0 };
  if (rest.length > 0) return { output: `${USAGE_DOCS_INIT}\n\nunrecognized: ${rest[0]}`, exitCode: 2 };
  return initDocs(process.cwd());
}
