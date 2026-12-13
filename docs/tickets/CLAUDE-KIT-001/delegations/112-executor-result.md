# 112 — executor result: agent text refresh, name clash, MCP refusal, ADR origin start, version 2.1.110

Status: delivered and verified by the orchestrator.

## Changes

- `src/agents/delivered.ts` (new), `src/agents/seed.ts`, `src/setup/run.ts`: a seeded agent file whose bytes equal an earlier delivery is refreshed; anything else is kept and reported. A file reached through a symlink is not written. A new delivered text needs the replaced hash added to `delivered.ts`; a history test enforces it.
- `src/skills/install.ts`: a skill whose name clashes is skipped and reported; the others install. If every name clashes, nothing is written.
- `src/mcp/tool.ts`: a `setup` with exit code other than 0 returns the error shape.
- `workflow.docs.adr_origin_from`: K1 skips ADRs with a lower number; set to 28 here; an invalid value warns and every ADR is checked.
- Version 2.1.109 to 2.1.110 (`package.json`, `package-lock.json`, `.version-checksum.json`, the last one rewritten by the build check).

Existing tests changed: `tests/skills-conflito.test.ts` (the whole-set abort is what item 2 removes), `tests/skills-fixtures.ts` (the fake installer honours `--skill`), `tests/mcp-tool-target.test.ts` (a refusal was expected as success).

## Verification (orchestrator)

`npm run verify` exits 0: 202 files, 2055 tests passed, none failed. `node dist/cli.js ticket check`: 15 OK, 0 WARN, 0 FAIL.

## Left open

- The history test of `delivered.ts` is skipped on a shallow clone, and CI checks out at the default depth, so it does not run there.
- On a name clash the approval plan still shows `--skill *`, while the command run lists the other names only.
- In this repository `behavior.md` and `description.md` of the maestro equal the first delivery, so the next `setup` refreshes them. `setup` was not run here.
