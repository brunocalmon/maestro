import { closeSync, existsSync, fsyncSync, lstatSync, openSync, renameSync, unlinkSync, writeSync } from "node:fs";
import { join } from "node:path";
import { fail, ok, runSteps, type Outcome, type Step } from "../task/shell.js";
import { readText, shownPath, ticketDir, type Context } from "./context.js";
import { compareEntries, readProgress, renderProgress, today, type Entry, type Progress } from "./files.js";

/** Writes `text` to a temporary file next to `path`, flushes it, then renames it over `path`; the temporary file is removed if anything fails. */
function writeAtomic(path: string, text: string): void {
  const temporary = `${path}.tmp-${process.pid}`;
  let fd: number | null = null;
  try {
    fd = openSync(temporary, "wx");
    writeSync(fd, text);
    fsyncSync(fd);
    closeSync(fd);
    fd = null;
    renameSync(temporary, path);
  } catch (error) {
    if (fd !== null) closeSync(fd);
    // Only a file this call created is removed: if `wx` failed, the path was somebody else's.
    if (fd !== null || existsSync(temporary)) removeIfOurs(temporary, error);
    throw error;
  }
}

function removeIfOurs(temporary: string, error: unknown): void {
  if ((error as NodeJS.ErrnoException).code === "EEXIST" || (error as NodeJS.ErrnoException).code === "EISDIR") return;
  try {
    unlinkSync(temporary);
  } catch {
    /* already gone */
  }
}

/** The progress with `entry` set: replaced in place on an existing pair, else inserted in order. */
function withEntry(p: Progress, entry: Entry): { progress: Progress; unchanged: boolean } {
  const at = p.entries.findIndex((e) => compareEntries(e, entry) === 0);
  const unchanged = at >= 0 && p.entries[at]!.status === entry.status;
  const entries = at >= 0 ? p.entries.map((e, i) => (i === at ? entry : e)) : [...p.entries, entry].sort(compareEntries);
  return { progress: { ...p, updated: today(), entries }, unchanged };
}

/** `maestro ticket progress set`: P2-P4, stopping at the first FAIL. */
export function setProgress(ctx: Context, id: string, entry: Entry): Outcome {
  const path = join(ticketDir(ctx, id), "PROGRESS.yaml");
  const shown = shownPath(ctx, id, "PROGRESS.yaml");
  let next: { progress: Progress; unchanged: boolean };
  const read = (): Step => {
    if (!existsSync(path)) return fail("P2", "PROGRESS.yaml missing; run maestro ticket init");
    if (lstatSync(path).isSymbolicLink()) return fail("P2", `${shown} is a symlink; replacing it would drop the link, so it is refused; nothing was written`);
    const current = readProgress(readText(path) ?? "", id);
    if (typeof current === "string") return fail("P2", `PROGRESS.yaml is invalid: ${current}; nothing was written`);
    next = withEntry(current, entry);
    return ok("P2", `${shown} valid, ${current.entries.length} entries`);
  };
  const write = (): Step => {
    try {
      writeAtomic(path, renderProgress(next.progress));
    } catch (error) {
      return fail("P3", `could not write ${shown}: ${(error as Error).message}; the old file is intact`);
    }
    return ok("P3", `wrote ${shown}`);
  };
  const what = `phase ${entry.phase} ${entry.category}`;
  return runSteps([
    () => ok("P1", `ticket ${id}`),
    read,
    write,
    () => ok("P4", `${what} ${next.unchanged ? "unchanged" : entry.status}`),
  ]);
}
