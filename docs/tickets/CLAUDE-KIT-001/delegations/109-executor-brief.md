## Role

executor

## Task

Three changes, tests first (red, then green) for every change in `src/`.

**1. Resume gap of `maestro docs migrate` (`src/docs/migrate.ts`, `earlierRun`).** On a resume, an unstaged change to a non-markdown file inside a moved folder (for example `docs/T-1/data.png` moved to `docs/tickets/T-1/data.png`, then edited) is accepted and left unstaged, and so is an unstaged edit to a skeleton file (for example `docs/tickets/_template/ARCHITECTURE.md`). Cause: `c.unstaged === "M"` is allowed and, for non-markdown files, only the index blob is compared with HEAD. Refuse with `FAIL M1` unless the working-tree bytes equal HEAD (or, for a skeleton file, the text `docs init` writes). The existing resume cases must keep working. Add tests for: each of the two refusals; an unrelated untracked file in a resumed tree; an unrelated staged rename in a resumed tree (the last two are refused today and lack tests).

**2. New commands `maestro docs new` and `maestro docs status`** (`src/docs/`, help text in `src/docs/command.ts`, conventions of `maestro docs` and `maestro task`: each step prints `OK|FAIL <id> <what>`, stop at the first `FAIL`, strict parsing, usage error exits 2, docs root is `workflow.docs.root` resolved from the git root).
- `maestro docs new <kind> <slug> [--ticket <id>]`, kinds `brainstorm`, `discussion`, `rfc`, `prd`, `issue`. File: `<root>/<kind>s/<name>.md`, where `<name>` is `<YYYY-MM-DD>-<slug>` for brainstorm and discussion and `<slug>` for rfc, prd and issue (see the `README.md` of each folder). The slug is lowercase letters, digits and hyphens; anything else exits 2 (no path traversal). It refuses a duplicate with `FAIL` and writes nothing; it never overwrites. A missing kind folder is a `FAIL` that points to `maestro docs init`.
- Header (YAML front matter): `author`, `participants` (`[author]`), `date`, `ticket` (the `--ticket` value, else empty; an unknown ticket folder is a `FAIL`), `status` (`open`), `origin` (empty). Then a title and the section headings that the folder's `README.md` names (PRD: problem, users, requirements, out of scope; RFC: problem, proposal, alternatives, open questions; discussion: question, positions, outcome; issue: evidence, state; brainstorm: free text). `author` is a slug of `git config user.name`, falling back to the system login, never the e-mail. Keep the author lookup in one small function: a later task replaces its source.
- `maestro docs status`: one line per kind of the layout (the ten kinds, `findings` counting its three subfolders), with the number of documents (a `README.md` does not count) and a mark on the empty ones. Read only, exit 0.

**3. ADR 0028** (`docs/adr/0028-docs-wiki-structure.md`, status stays `PROPOSED`):
- Add a decision on the producers of the wiki kinds: who produces each, when, and how it is checked. Source: the table "Wiki records and their producers" of `docs/rfcs/config-agents-skills-docs-lifecycle.md` and Q72 of `docs/tickets/CLAUDE-KIT-001/QUESTIONS.md`: brainstorm (end of a grilling or exploration, maestro; `Records:` field of the `LOGBOOK.md` entry), discussion (a conversation with a decision that does not become an ADR, maestro; same field), rfc (any proposal that may become an ADR; maestro with the human; `open|accepted|rejected`; WARN for an ADR without an origin RFC or discussion and for an accepted RFC without ADR), prd (before `ticket-init` of a new task; human with maestro; WARN when the ticket `INDEX.md` links none), issue (a finding with "new ticket: yes"; maestro; the finding cites the `issues/` file or the tracker number). State honestly that a hook cannot know a discussion happened.
- Add the contracts of `docs new` and `docs status` as built. In "Enforced vs only stated", say that the checks and the `Records:` field are delivered by a later step of this phase, not yet by this one.
- Fix two sentences: the one saying M8 confirms "no link of the moved files broken" (M8 only checks that nothing is loose at the root; broken links are a `WARN` of M6), and make "anything else is refused" true after change 1.
- Cite the origin (the RFC and the discussion) in the ADR.

## Acceptance criteria

- Both refusals of change 1 print `FAIL M1` and leave the tree byte-identical; the existing tests of `tests/docs-migrate.test.ts` still pass.
- `docs new` creates each of the five kinds with the header; a duplicate, a bad slug, an unknown kind, an unknown ticket and a missing folder fail without writing.
- `docs status` lists the ten kinds with counts and marks the empty ones.
- Tests of every new behavior were red before the change and are green after; report the red run.
- `npx tsc` passes; `npx vitest run` passes, or every failure is reported with its cause.
- The ADR matches the behavior.

## Context

- `src/docs/` (`command.ts`, `init.ts`, `layout.ts`, `migrate.ts`, `scan.ts`), `tests/docs-*.test.ts`, `tests/task-fixtures.ts`.
- Methodology: `docs/tickets/CLAUDE-KIT-001/METHODOLOGY.md`. Tests use real git repositories, no mocks.
- Documents are written in `en_US`.

## Constraints

- Allowed files: `src/docs/`, `src/cli.ts` only if the dispatch needs it, `tests/`, `docs/adr/0028-docs-wiki-structure.md`. Nothing else; report what you would change elsewhere.
- Do not implement the alias, the `Records:` field, `ticket check` rules, hooks or skill text.
- Do not bump the version and do not run `npm run build` or `npm run verify`: the build refuses a changed `src/` without a bump, and a later task bumps once. Use `npx tsc` and `npx vitest run`.
- Do not commit, stage, push or open a PR. No mention of an AI anywhere.
- Outward actions allowed (push, PR, merge, deploy, shared data, tracker): none.
- Temporary files (clones, logs, probes): only in the directory printed by `node dist/cli.js task tmp new --branch feat/CLAUDE-KIT-001` (its last line); never `mktemp -d`.
- Truth stays in the repository: evidence that justifies a result goes in your returned report or `tests/`.
- If you reach about two thirds of your context, stop and report what is done and what is left.

## Verification

```bash
cd /home/bcalmon/Projects/maestro-wt-phase8c
npx tsc && npx vitest run tests/docs-
npx vitest run
git status --short
```

## Expected output

Per change: what was changed (files), the red run and the green run (counts), decisions you took where this briefing was silent, anything left or out of scope.
