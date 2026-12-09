import { closeSync, existsSync, fsyncSync, lstatSync, openSync, readFileSync, renameSync, statSync, unlinkSync, writeSync } from "node:fs";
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

/** A lock with no readable pid (its owner died between creating and filling it) is stale after this long. */
const EMPTY_LOCK_MS = 10_000;

/** True when the lock at `path` belongs to a process that is gone (a killed `progress set`), or is an empty lock older than EMPTY_LOCK_MS. */
function lockIsStale(path: string): boolean {
  try {
    const pid = Number(readFileSync(path, "utf8").trim());
    if (Number.isInteger(pid) && pid > 0) {
      try {
        process.kill(pid, 0);
        return false;
      } catch (error) {
        return (error as NodeJS.ErrnoException).code === "ESRCH";
      }
    }
    return Date.now() - statSync(path).mtimeMs > EMPTY_LOCK_MS;
  } catch {
    return false;
  }
}

/** Takes the lock of PROGRESS.yaml (a file created with `wx`, holding our pid): null on success, else the reason it was refused. A stale lock is cleared once. */
function takeLock(lock: string, shown: string): string | null {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = openSync(lock, "wx");
      try {
        writeSync(fd, `${process.pid}\n`);
      } finally {
        closeSync(fd);
      }
      return null;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") return `could not take the lock ${shown}.lock: ${(error as Error).message}; nothing was written`;
      if (attempt === 0 && lockIsStale(lock)) {
        try {
          unlinkSync(lock);
        } catch {
          /* somebody else cleared it */
        }
        continue;
      }
    }
  }
  return `another maestro ticket progress set is writing ${shown} (lock ${shown}.lock); nothing was written; run it again`;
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
    const text = readText(path);
    if (text === null) return fail("P2", `${shown} is not a readable file; nothing was written`);
    const current = readProgress(text, id);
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
  const lock = `${path}.lock`;
  const locked = (): Step => {
    const refused = takeLock(lock, shown);
    return refused === null ? ok("P1", `ticket ${id}`) : fail("P1", refused);
  };
  const what = `phase ${entry.phase} ${entry.category}`;
  let held = false;
  try {
    return runSteps([
      () => {
        const step = locked();
        held = step.ok;
        return step;
      },
      read,
      write,
      () => ok("P4", `${what} ${next.unchanged ? "unchanged" : entry.status}`),
    ]);
  } finally {
    if (held) {
      try {
        unlinkSync(lock);
      } catch {
        /* already gone */
      }
    }
  }
}
