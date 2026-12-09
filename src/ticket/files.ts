/** Readers and the writer of the files of a ticket folder. Pure text in, text out (ADR 0027). */

export const PROGRESS_HEADER = "# Cache of LOGBOOK.md. Written only by `maestro ticket progress set`; never edit by hand.";
export const BEGIN_MARKER = "<!-- maestro:next-session:begin -->";
export const END_MARKER = "<!-- maestro:next-session:end -->";
export const STATUSES = ["pending", "in-progress", "done"] as const;
/** A phase: a decimal integer without leading zeros, at most 999999, so it always prints and reads back as itself (never `1e+21`). */
export const PHASE_RE = /^(0|[1-9][0-9]{0,5})$/;
export const CATEGORY_RE = /^[a-z][a-z0-9-]{0,39}$/;

export interface Entry {
  phase: number;
  category: string;
  status: string;
}
export interface Progress {
  ticket: string;
  updated: string;
  entries: Entry[];
}

/** Today's local date, YYYY-MM-DD. */
export function today(): string {
  const d = new Date();
  const p = (n: number): string => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Index of the closing `---` of a front matter that opens on the first line, or -1. */
function frontMatterEnd(lines: readonly string[]): number {
  return lines[0] === "---" ? lines.indexOf("---", 1) : -1;
}

/**
 * The `key: value` lines of the front matter (a trailing `# comment` dropped), or the reason there is none:
 * no front matter, CRLF line endings, or a key given twice (the reader and `setFrontMatter` would pick different lines).
 */
export function frontMatter(text: string): Record<string, string> | string {
  const lines = text.split("\n");
  const end = frontMatterEnd(lines);
  if (end < 0) return lines[0] === "---\r" || (lines[0] === "---" && lines.indexOf("---\r", 1) >= 0) ? "CRLF line endings are not accepted; the front matter must use LF" : "no front matter";
  const out: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const line of lines.slice(1, end)) {
    const m = /^([A-Za-z_-]+):(.*)$/.exec(line);
    if (m === null) continue;
    if (Object.hasOwn(out, m[1]!)) return `the front matter has the key ${m[1]} more than once`;
    out[m[1]!] = m[2]!.replace(/\s+#.*$/, "").trim();
  }
  return out;
}

/** `text` with each given front matter line replaced whole, or why it cannot be (a missing front matter or key). */
export function setFrontMatter(text: string, values: Record<string, string>): { text: string } | { error: string } {
  const lines = text.split("\n");
  const end = frontMatterEnd(lines);
  if (end < 0) return { error: "has no front matter" };
  for (const [key, value] of Object.entries(values)) {
    const at = lines.findIndex((l, i) => i > 0 && i < end && l.startsWith(`${key}:`));
    if (at < 0) return { error: `has no ${key} line` };
    lines[at] = `${key}: ${value}`;
  }
  return { text: lines.join("\n") };
}

const ENTRY_RES = [/^  - phase: (.*)$/, /^    category: (.*)$/, /^    status: (.*)$/];

/** Reads PROGRESS.yaml with the strict subset reader; a string is the reason it is invalid. `id` is the ticket it must belong to. */
export function readProgress(text: string, id: string): Progress | string {
  if (text.includes("\r")) return "line endings must be LF";
  const lines = text.split("\n");
  if (lines.pop() !== "") return "the file must end with one newline";
  if (lines[0] !== PROGRESS_HEADER) return "line 1 is not the cache comment";
  const ticket = /^ticket: (\S+)$/.exec(lines[1] ?? "")?.[1];
  if (ticket === undefined) return "line 2 is not `ticket: <id>`";
  if (ticket !== id) return `ticket is ${ticket}, expected ${id}`;
  const updated = /^updated: ([0-9]{4}-[0-9]{2}-[0-9]{2})$/.exec(lines[2] ?? "")?.[1];
  if (updated === undefined) return "line 3 is not `updated: YYYY-MM-DD`";
  const entries: Entry[] = [];
  if (lines[3] === "entries: []" && lines.length === 4) return { ticket, updated, entries };
  if (lines[3] !== "entries:" || lines.length === 4) return "line 4 is not `entries:` or `entries: []`";
  if ((lines.length - 4) % 3 !== 0) return "an entry does not have exactly phase, category and status";
  for (let at = 4; at < lines.length; at += 3) {
    const got = ENTRY_RES.map((re, k) => re.exec(lines[at + k] ?? "")?.[1]);
    const [phase, category, status] = got;
    if (phase === undefined || category === undefined || status === undefined) return `line ${at + 1}: an entry must be \`  - phase: <n>\`, \`    category: <name>\`, \`    status: <status>\``;
    if (!PHASE_RE.test(phase)) return `line ${at + 1}: phase "${phase}" is not an integer from 0 to 999999 without leading zeros`;
    if (!CATEGORY_RE.test(category)) return `line ${at + 2}: category "${category}" is not valid`;
    if (!(STATUSES as readonly string[]).includes(status)) return `line ${at + 3}: status "${status}" is not pending, in-progress or done`;
    const entry = { phase: Number(phase), category, status };
    const prev = entries.at(-1);
    if (prev !== undefined) {
      if (prev.phase === entry.phase && prev.category === entry.category) return `duplicate entry for phase ${phase} ${category}`;
      if (compareEntries(prev, entry) > 0) return `entries are out of order at phase ${phase} ${category} (phase ascending, then category)`;
    }
    entries.push(entry);
  }
  return { ticket, updated, entries };
}

/** Phase ascending (numeric), then category in byte order. */
export const compareEntries = (a: Entry, b: Entry): number => a.phase - b.phase || (a.category < b.category ? -1 : a.category > b.category ? 1 : 0);

/** The exact text of PROGRESS.yaml. */
export function renderProgress(p: Progress): string {
  const entries = p.entries.length === 0 ? ["entries: []"] : ["entries:", ...p.entries.flatMap((e) => [`  - phase: ${e.phase}`, `    category: ${e.category}`, `    status: ${e.status}`])];
  return [PROGRESS_HEADER, `ticket: ${p.ticket}`, `updated: ${p.updated}`, ...entries, ""].join("\n");
}

/** The exact NEXT-SESSION.md that `init` creates: an empty delimited block. */
export function renderNextSession(id: string, mode: string, updated: string): string {
  return [
    "---", `ticket: ${id}`, `mode: ${mode}`, `updated: ${updated}`, "---", "", `# Next session — ${id}`, "",
    "The maestro writes the prompt for the next session between the two markers",
    "below, as plain text, and replaces the whole block each time. `maestro ticket",
    "status` copies it verbatim.", "", BEGIN_MARKER, END_MARKER, "",
  ].join("\n");
}

/** The lines between the two markers, or why there is no block. Used by `status` (the prompt) and `check` (T4). */
export function nextSessionBlock(text: string): { lines: string[] } | { why: string } {
  const lines = text.split("\n");
  const at = (marker: string): number[] => lines.flatMap((l, i) => (l.trim() === marker ? [i] : []));
  const [begins, ends] = [at(BEGIN_MARKER), at(END_MARKER)];
  if (begins.length === 0) return { why: "has no maestro:next-session:begin marker" };
  if (ends.length === 0) return { why: "has no maestro:next-session:end marker" };
  if (begins.length > 1) return { why: "has more than one maestro:next-session:begin marker" };
  if (ends.length > 1) return { why: "has more than one maestro:next-session:end marker" };
  if (ends[0]! < begins[0]!) return { why: "has the end marker before the begin marker" };
  return { lines: lines.slice(begins[0]! + 1, ends[0]!) };
}

/** The state of each phase from its entries: all done is done, all pending is pending, anything else in-progress. */
export function phaseStates(entries: readonly Entry[]): { phase: number; state: string; entries: Entry[] }[] {
  const phases = [...new Set(entries.map((e) => e.phase))];
  return phases.map((phase) => {
    const own = entries.filter((e) => e.phase === phase);
    const state = own.every((e) => e.status === "done") ? "done" : own.every((e) => e.status === "pending") ? "pending" : "in-progress";
    return { phase, state, entries: own };
  });
}
