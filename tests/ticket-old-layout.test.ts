import { afterEach, describe, expect, it } from "vitest";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ID, indexText, makeTicketRepo, ticket } from "./ticket-fixtures";
import type { TaskRepo } from "./task-fixtures";

let repo: TaskRepo;
afterEach(() => repo?.cleanup());
const oldTicket = (): void => {
  mkdirSync(join(repo.project, "docs", ID), { recursive: true });
  writeFileSync(join(repo.project, "docs", ID, "INDEX.md"), indexText(ID));
};
const HINT = "maestro docs migrate --dry-run";

describe("a ticket still at <docs.root>/<ticket>/", () => {
  it("status says it is in the old layout and to run the migrate dry run", () => {
    repo = makeTicketRepo();
    oldTicket();
    const r = ticket(repo.project, "status", "--ticket", ID);
    expect(r.exitCode).not.toBe(0);
    expect(r.output).toContain("docs/tickets/TKT-1/");
    expect(r.output).toContain(HINT);
  });

  it("status without a ticket id lists the old-layout folder and the hint", () => {
    repo = makeTicketRepo();
    oldTicket();
    const r = ticket(repo.project, "status");
    expect(r.exitCode).not.toBe(0);
    expect(r.output).toContain("under docs/tickets/");
    expect(r.output).toContain(HINT);
  });

  it("a ticket that is nowhere does not get the migrate hint", () => {
    repo = makeTicketRepo();
    const r = ticket(repo.project, "status", "--ticket", ID);
    expect(r.exitCode).not.toBe(0);
    expect(r.output).not.toContain(HINT);
  });
});
