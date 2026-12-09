import { existsSync, lstatSync, type Stats, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fail, ok, runSteps, warn, type Outcome, type Step } from "../task/shell.js";
import { ticketFolder } from "../docs/layout.js";
import { oldLayoutNote, readText, shownPath, ticketDir, type Context } from "./context.js";
import { BEGIN_MARKER, END_MARKER, frontMatter, nextSessionBlock, renderNextSession, renderProgress, today } from "./files.js";

/** A file to write: its name, its whole text, and what was done, for the message. */
interface Write {
  name: string;
  text: string;
}

/** The lstat of `path`, or null when nothing is there (a dangling symlink is something). */
function look(path: string): Stats | null {
  try {
    return lstatSync(path) ?? null;
  } catch {
    return null;
  }
}

const NEXT_SESSION = "NEXT-SESSION.md";
const PROGRESS = "PROGRESS.yaml";

/** How many lines of `text` are exactly `marker` (spaces around it allowed, as `status` reads them). */
const countMarker = (text: string, marker: string): number => text.split("\n").filter((l) => l.trim() === marker).length;

/** `text` with an empty delimited block added at the end; nothing before the end is touched. */
const withBlock = (text: string): string => `${text}${text.endsWith("\n") ? "" : "\n"}\n${BEGIN_MARKER}\n${END_MARKER}\n`;

/**
 * Writes each file to a temporary sibling first, then renames them; on an error only those temporary files are removed
 * (no rollback). `written` names the files already renamed into place when it failed: empty means nothing changed.
 */
export function writeAtomically(dir: string, writes: readonly Write[]): { error: string; written: string[] } | null {
  const temps: string[] = [];
  const written: string[] = [];
  try {
    for (const w of writes) {
      const temp = join(dir, `.${w.name}.adopt-${process.pid}`);
      temps.push(temp);
      writeFileSync(temp, w.text, { flag: "wx" });
    }
    writes.forEach((w, i) => {
      renameSync(temps[i]!, join(dir, w.name));
      written.push(w.name);
    });
    return null;
  } catch (error) {
    for (const temp of temps) rmSync(temp, { force: true });
    return { error: (error as Error).message, written };
  }
}

/** `maestro ticket init --adopt`: A1-A4 check, A5 writes; stops at the first FAIL; adds only what is missing and never overwrites. */
export function adoptTicket(ctx: Context, id: string): Outcome {
  const dir = ticketDir(ctx, id);
  const shown = `${ticketFolder(ctx.docsRoot, id)}/`;
  const writes: Write[] = [];
  let mode = "";
  const a1 = (): Step => {
    const found = look(dir);
    if (found === null) return fail("A1", `${shown} does not exist${oldLayoutNote(ctx, id) || `; run maestro ticket init --ticket ${id} --mode full|local without --adopt`}`);
    if (!found.isDirectory()) return fail("A1", `${shown} is not a folder of its own (a file or a symlink); nothing was changed`);
    return ok("A1", `${shown} exists`);
  };
  const a2 = (): Step => {
    const text = readText(join(dir, "INDEX.md"));
    if (text === null) return fail("A2", `${shown}INDEX.md ${existsSync(join(dir, "INDEX.md")) ? "is not a readable file" : "is missing"}; nothing was changed`);
    const fm = frontMatter(text);
    if (typeof fm === "string") return fail("A2", `${shown}INDEX.md: ${fm}; nothing was changed`);
    if (fm.ticket !== id) return fail("A2", `${shown}INDEX.md has ticket ${fm.ticket === undefined ? "missing" : fm.ticket}, expected ${id}; nothing was changed`);
    if (fm.mode !== "full" && fm.mode !== "local") return fail("A2", `${shown}INDEX.md has mode ${fm.mode === undefined ? "missing" : fm.mode}, expected full or local; nothing was changed`);
    mode = fm.mode;
    return ok("A2", `INDEX.md: ticket ${id}, mode ${mode}`);
  };
  const a3 = (): Step => {
    if (look(join(dir, PROGRESS)) !== null) return ok("A3", `${PROGRESS} exists; left untouched`);
    writes.push({ name: PROGRESS, text: renderProgress({ ticket: id, updated: today(), entries: [] }) });
    return ok("A3", `${PROGRESS} is missing; it will be created empty`);
  };
  const a4 = (): Step => {
    const path = join(dir, NEXT_SESSION);
    if (look(path) === null) {
      writes.push({ name: NEXT_SESSION, text: renderNextSession(id, mode, today()) });
      return ok("A4", `${NEXT_SESSION} is missing; it will be created`);
    }
    if (look(path)!.isSymbolicLink()) return fail("A4", `${shown}${NEXT_SESSION} is a symlink; replacing it would drop the link, so it is refused; nothing was changed`);
    const text = readText(path);
    if (text === null) return fail("A4", `${shown}${NEXT_SESSION} cannot be read as a file; nothing was changed`);
    const [begins, ends] = [countMarker(text, BEGIN_MARKER), countMarker(text, END_MARKER)];
    if (begins > 0 && ends > 0) {
      const block = nextSessionBlock(text);
      if ("why" in block) return warn("A4", `${NEXT_SESSION} ${block.why}; left untouched, and maestro ticket check (T4) will fail until you fix it by hand`);
      return ok("A4", `${NEXT_SESSION} has its markers; left untouched`);
    }
    if (begins > 0 || ends > 0) return fail("A4", `${shown}${NEXT_SESSION} has only one of its two markers, which is ambiguous; fix it by hand; nothing was changed`);
    writes.push({ name: NEXT_SESSION, text: withBlock(text) });
    return ok("A4", `${NEXT_SESSION} has no markers; an empty delimited block will be appended`);
  };
  const a5 = (): Step => {
    if (writes.length === 0) return ok("A5", "nothing to adopt: nothing was written");
    const failed = writeAtomically(dir, writes);
    if (failed !== null) {
      const names = writes.map((w) => w.name).join(" and ");
      const state = failed.written.length === 0 ? "nothing was changed" : `already written: ${failed.written.join(", ")}; not written: ${writes.filter((w) => !failed.written.includes(w.name)).map((w) => w.name).join(", ")}; nothing was rolled back`;
      return fail("A5", `could not write ${names}: ${failed.error}; ${state}`);
    }
    return ok("A5", `wrote ${writes.map((w) => w.name).join(" and ")}`);
  };
  const result = runSteps([a1, a2, a3, a4, a5]);
  if (result.exitCode !== 0) return result;
  return { output: `${result.output}\nnext: run maestro ticket progress set for each phase, then fill the block of ${shownPath(ctx, id, NEXT_SESSION)}`, exitCode: 0 };
}
