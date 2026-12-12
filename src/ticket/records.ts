/**
 * The `Records:` field of `LOGBOOK.md` (ADR 0028): each dated `## ` entry says which documents it produced.
 * Read by `ticket check` (steps L2 and L3) and by the `stop-logbook` hook. Only `notFiles` reads the working tree.
 * An entry is append-only, so it is corrected by a new line: its last `Records:` line is the one judged.
 */
import { statSync } from "node:fs";
import { join } from "node:path";
import { isFilled, markdownLines } from "../guards/ticket-state.js";

/** The two accepted forms, as shown to the person or agent who has to write one. */
export const RECORDS_FORMS = "`- Records: <path>, <path>` (repository-relative paths of existing files) or `- Records: none: <reason>`";

export interface Listed {
  path: string;
  /** Line of `LOGBOOK.md`, from 1. */
  line: number;
}

export interface LogEntry {
  /** Line of the `## <date>` heading, from 1. */
  line: number;
  /** True when the last `Records:` line of the entry is written in one of the two forms. */
  recorded: boolean;
  /** The paths of that line; the entry is valid only when `notFiles` finds none of them missing. */
  paths: Listed[];
}

const ENTRY = /^## [0-9]{4}-[0-9]{2}-[0-9]{2}/;
const FIELD = /^- Records:(.*)$/;
/** A Markdown link, inline: `[text](target)`, the target optionally in `<>` and followed by a title. */
const LINK = /\[[^\]]*\]\(\s*<?([^)\s>]*)>?(?:\s+"[^"]*")?\s*\)/g;

/** The paths of a valid value (none for `none: <reason>`), or `null` when the value is neither form. */
function parseValue(value: string): string[] | null {
  const none = /^none\b(.*)$/.exec(value);
  if (none !== null) {
    const reason = /^:(.*)$/.exec(none[1]!)?.[1];
    return reason !== undefined && isFilled(reason) ? [] : null;
  }
  // A link stands for its target (a leading `/` there is the repository root), and `path#anchor` for its file.
  // Links are replaced before splitting, as their text may hold a comma.
  const paths = value
    .replace(LINK, (_, target: string) => target.replace(/^\//, ""))
    .split(",")
    .map((part) => part.trim().replace(/^`(.*)`$/, "$1").replace(/#.*$/, ""));
  // Repository-relative, so no spaces (a sentence is not a path), no placeholder, not absolute and never out of the repository.
  return paths.every((p) => isFilled(p) && !/\s|[<>]|^\/|^~|(^|\/)\.\.(\/|$)/.test(p)) ? paths : null;
}

/** The listed paths that are not a file under `top`, each once. */
export function notFiles(top: string, paths: readonly Listed[]): Listed[] {
  const isFile = (path: string): boolean => {
    try {
      return statSync(join(top, path)).isFile();
    } catch {
      return false;
    }
  };
  return paths.filter((listed, i) => !isFile(listed.path) && paths.findIndex((other) => other.path === listed.path) === i);
}

/** The dated entries of a logbook, in file order; a line inside a fence or a comment is not read. */
export function logEntries(logbook: string): LogEntry[] {
  const entries: LogEntry[] = [];
  let open: LogEntry | null = null;
  markdownLines(logbook).forEach((text, i) => {
    const line = i + 1;
    if (text.startsWith("## ")) {
      open = ENTRY.test(text) ? { line, recorded: false, paths: [] } : null;
      if (open !== null) entries.push(open);
      return;
    }
    // The line is often written as a sentence; its final period is not part of the last path.
    const value = FIELD.exec(text)?.[1]?.trim().replace(/\.$/, "");
    if (value === undefined || open === null) return;
    const paths = parseValue(value);
    open.recorded = paths !== null;
    open.paths = (paths ?? []).map((path) => ({ path, line }));
  });
  return entries;
}
