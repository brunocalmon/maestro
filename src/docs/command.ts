import type { Outcome } from "../task/shell.js";
import { initDocs } from "./init.js";
import { migrateDocs } from "./migrate.js";
import { docsStatus, isRecordName, isSlug, newDoc } from "./record.js";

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
export const USAGE_DOCS_NEW =
  "usage: maestro docs new <brainstorm|discussion|rfc|prd|issue> <slug> [--ticket <id>]\n\n" +
  "Creates one record in its folder under workflow.docs.root: <kind>s/<YYYY-MM-DD>-<slug>.md for brainstorm and discussion,\n" +
  "<kind>s/<slug>.md for rfc, prd and issue. The slug is lowercase letters, digits and hyphens. The file has a header (author,\n" +
  "participants, date, ticket, status open, origin), a title and the sections of the folder's README. The author is the alias\n" +
  "in .maestro/state/user.yaml (of this worktree, else of the main checkout), else a slug of git config user.name, else of the\n" +
  "system login; never an e-mail. --ticket names a folder of <docs.root>/tickets/. Steps N1-N5. It never overwrites. Exit codes: 0 created; 1 a FAIL (nothing written); 2 usage.";
export const USAGE_DOCS_STATUS =
  "usage: maestro docs status\n\n" +
  "Prints one line per kind of the layout with the number of documents and marks the empty ones: the *.md files of the folder\n" +
  "(README.md does not count), for findings those of its three subfolders, for tickets the ticket folders. Steps S1-S2. Read\n" +
  "only. Exit codes: 0 reported; 1 a FAIL (not a git tree); 2 usage.";
export const USAGE_DOCS =
  "usage: maestro docs <init|migrate|new|status> ...\n\n" +
  "  init      Create the missing folders of the docs layout, each with its README.\n" +
  "  migrate   Move an old docs tree into the layout with git mv (--dry-run to see the plan).\n" +
  "  new       Create a brainstorm, discussion, rfc, prd or issue with its header.\n" +
  "  status    Count the documents of each kind.\n\n" +
  "Run `maestro docs <subcommand> --help` for the full usage.";

const isHelp = (a: string): boolean => a === "--help" || a === "-h";

/** `docs new`: two positionals and at most one `--ticket <id>`, in any order. */
function formatNew(args: readonly string[]): Outcome {
  const usage = (why: string): Outcome => ({ output: `${USAGE_DOCS_NEW}\n\n${why}`, exitCode: 2 });
  const words: string[] = [];
  let ticket: string | undefined;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]!;
    if (isHelp(arg)) return { output: USAGE_DOCS_NEW, exitCode: 0 };
    if (arg === "--ticket") {
      if (ticket !== undefined) return usage("--ticket was given twice");
      i += 1;
      ticket = args[i];
      if (ticket === undefined || ticket.startsWith("-")) return usage("missing value for --ticket");
    } else if (arg.startsWith("-")) return usage(`unrecognized: ${arg}`);
    else words.push(arg);
  }
  const [kind, slug, extra] = words;
  if (kind === undefined || slug === undefined) return usage("a kind and a slug are required");
  if (extra !== undefined) return usage(`unrecognized: ${extra}`);
  if (!isRecordName(kind)) return usage(`unknown kind: ${kind}`);
  if (!isSlug(slug)) return usage(`bad slug "${slug}": lowercase letters, digits and hyphens only`);
  return newDoc(process.cwd(), kind, slug, ticket);
}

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
  if (sub === "new") return formatNew(rest);
  if (sub === "status") {
    if (rest.some(isHelp)) return { output: USAGE_DOCS_STATUS, exitCode: 0 };
    if (rest.length > 0) return { output: `${USAGE_DOCS_STATUS}\n\nunrecognized: ${rest[0]}`, exitCode: 2 };
    return docsStatus(process.cwd());
  }
  if (sub !== "init") return { output: `${USAGE_DOCS}\n\nunrecognized subcommand: ${sub}`, exitCode: 2 };
  if (rest.some(isHelp)) return { output: USAGE_DOCS_INIT, exitCode: 0 };
  if (rest.length > 0) return { output: `${USAGE_DOCS_INIT}\n\nunrecognized: ${rest[0]}`, exitCode: 2 };
  return initDocs(process.cwd());
}
