import { cpSync, existsSync, lstatSync, mkdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fail, ok, runSteps, type Outcome, type Step } from "../task/shell.js";
import { templateFolder, ticketFolder } from "../docs/layout.js";
import { readText, ticketDir, ticketsDir, type Context } from "./context.js";
import { renderNextSession, renderProgress, setFrontMatter, today } from "./files.js";

/** The ADR example: the one file of the template that a ticket does not start with. */
export const ADR_EXAMPLE = "adr/0001-decision-template.md";

/** True when anything is at `path`, a dangling symlink included. */
function taken(path: string): boolean {
  try {
    lstatSync(path);
    return true;
  } catch {
    return false;
  }
}

/** Removes the half-made folder; the only recursive removal, of a folder this command created, never forced. */
function discard(path: string): void {
  try {
    rmSync(path, { recursive: true, force: false });
  } catch {
    /* it is a temporary folder of ours; nothing else to do */
  }
}

/** `maestro ticket init`: I2-I7, stopping at the first FAIL; the folder appears only at the final rename. */
export function initTicket(ctx: Context, id: string, mode: string): Outcome {
  const TEMPLATE = templateFolder(ctx.docsRoot);
  const template = join(ctx.top, TEMPLATE);
  const target = ticketDir(ctx, id);
  const staging = join(ticketsDir(ctx), `.${id}.init-${process.pid}`);
  const shown = `${ticketFolder(ctx.docsRoot, id)}/`;
  const date = today();
  const copyAndEdit = (): Step => {
    try {
      mkdirSync(ticketsDir(ctx), { recursive: true });
      cpSync(template, staging, { recursive: true, filter: (src) => relative(template, src).split(sep).join("/") !== ADR_EXAMPLE });
    } catch (error) {
      discard(staging);
      return fail("I4", `could not copy the template: ${(error as Error).message}; nothing was created`);
    }
    return ok("I4", `copied ${TEMPLATE}/ without ${ADR_EXAMPLE}`);
  };
  const editIndex = (): Step => {
    const path = join(staging, "INDEX.md");
    const edited = setFrontMatter(readText(path) ?? "", { ticket: id, mode, status: "DRAFT", updated: date });
    if ("error" in edited) {
      discard(staging);
      return fail("I5", `INDEX.md of the template ${edited.error}`);
    }
    writeFileSync(path, edited.text);
    return ok("I5", `INDEX.md: ticket ${id}, mode ${mode}, status DRAFT, updated ${date}`);
  };
  const createFiles = (): Step => {
    try {
      writeFileSync(join(staging, "PROGRESS.yaml"), renderProgress({ ticket: id, updated: date, entries: [] }));
      writeFileSync(join(staging, "NEXT-SESSION.md"), renderNextSession(id, mode, date));
    } catch (error) {
      discard(staging);
      return fail("I6", `could not create PROGRESS.yaml and NEXT-SESSION.md: ${(error as Error).message}; nothing was created`);
    }
    return ok("I6", "created PROGRESS.yaml and NEXT-SESSION.md");
  };
  const publish = (): Step => {
    try {
      renameSync(staging, target);
    } catch (error) {
      discard(staging);
      return fail("I7", `could not create ${shown}: ${(error as Error).message}; nothing was created`);
    }
    return ok("I7", `created ${shown}`);
  };
  const result = runSteps([
    () => (existsSync(template) && statSync(template).isDirectory() ? ok("I2", `template found at ${TEMPLATE}/`) : fail("I2", `template not found at ${TEMPLATE}/; run maestro setup`)),
    () => (taken(target) ? fail("I3", `${shown} already exists; nothing was changed`) : ok("I3", `${shown} does not exist`)),
    copyAndEdit,
    editIndex,
    createFiles,
    publish,
  ]);
  return result.exitCode === 0 ? { output: `${result.output}\nnext: fill the placeholders of INDEX.md, then run maestro ticket status`, exitCode: 0 } : result;
}

