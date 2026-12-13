## Role

executor

## Task

Make each work record say what documents it produced. Tests first (red, then green) for every change in `src/`.

**1. The `Records:` field.** A `LOGBOOK.md` entry is a `## <date> — <title>` section. Each entry carries one line `- Records: <path>, <path>` (repository-relative paths, backticks optional) or `- Records: none: <reason>` (reason not empty). Add it to `resources/templates/LOGBOOK.md`. Older entries without it must not be penalised: only the last entry is required to have it.

**2. `maestro ticket check`** (`src/ticket/check.ts`), all `WARN`, never `FAIL` (human decision Q72), each naming the file and what to do:
- the last `LOGBOOK.md` entry has no valid `Records:` line;
- a path listed in any entry's `Records:` does not exist;
- an ADR under `<docs.adr>` whose front matter `ticket:` is the checked ticket cites no origin (no link or path into `rfcs/` or `discussions/`);
- an RFC under `<docs.root>/rfcs/` whose front matter `ticket:` is the checked ticket and `status: accepted` is cited by no ADR;
- the ticket `INDEX.md` has `type: new-task` in its front matter and links no file under `prds/`.
Add `type:` to `resources/templates/INDEX.md` (values `new-task` or other; absent means no PRD check). `ticket init` and `--adopt` must keep working.

**3. `stop-logbook`** (`src/guards/run.ts`, `logbookDenial`; `resources/hooks/stop-logbook.md` if its text needs it): when work is recorded but the last entry lacks a valid `Records:` line, block the end of the turn once, with a message that names the logbook and the two accepted forms. It must keep blocking at most once per turn.

**4. Skill text** (`resources/skills/`): tell the maestro when to run `maestro docs new <kind> <slug> [--ticket <id>]` and to fill `Records:`.
- `ticket-init`: a new task gets `type: new-task` in `INDEX.md` and a PRD linked there before `ticket init` work continues; at the end of the grilling, create a brainstorm when the session explored options.
- `ticket-analyze`: a proposal that may become an ADR is an RFC, and each ADR cites its origin RFC or discussion; a conversation with a decision that becomes no ADR is a discussion.
- `delegate` (and `workflow-rules.md` in it): each LOGBOOK entry has `Records:`; a finding marked "new ticket: yes" cites an `issues/` file or the tracker number.
- The `grilling` skill is third party and is not edited: put the grilling rules in the skills above, where they open it.

**5. Leftovers.** `src/cli.ts`: the top help says `docs <init|migrate>`, make it `docs <init|migrate|new|status>`. `docs/workflow/ticket-commands.md`: document `docs new`, `docs status` and the new checks. In `docs/adr/0028-docs-wiki-structure.md`, update "Enforced vs only stated": the checks and the hook are now delivered.

## Acceptance criteria

- Each of the five WARN appears in its case and not otherwise, with tests red before and green after.
- A ticket whose older entries lack `Records:` and whose last entry has it shows no `Records:` WARN.
- `stop-logbook` blocks once on a missing field and not at all when the field is valid; existing hook tests pass.
- `npx tsc` passes; `npx vitest run` passes except the 5 tests of `tests/budget.test.ts` and `tests/cycle-timings.test.ts`, which need a timings record written by `npm run verify`.
- Run `node dist/cli.js ticket check` on this repository and report its output.

## Context

- `src/ticket/`, `src/guards/run.ts`, `src/docs/record.ts` (the header `docs new` writes), `resources/templates/`, `resources/skills/`, `resources/hooks/stop-logbook.md`, `tests/ticket-*.test.ts`, the guard tests.
- ADR 0028 (producers of each wiki kind). Methodology: `docs/tickets/CLAUDE-KIT-001/METHODOLOGY.md`. Real git repositories in tests, no mocks. Documents in `en_US`.

## Constraints

- Allowed files: `src/ticket/`, `src/guards/`, `src/cli.ts`, `resources/`, `tests/`, `docs/workflow/ticket-commands.md`, `docs/adr/0028-docs-wiki-structure.md`. Nothing else (in particular not `.claude/`, `.maestro/` or the ticket folder); report what you would change elsewhere.
- Do not bump the version and do not run `npm run build` or `npm run verify`. Use `npx tsc` and `npx vitest run`.
- Do not commit, stage, push or open a PR. No mention of an AI anywhere.
- Outward actions allowed (push, PR, merge, deploy, shared data, tracker): none.
- Temporary files: only in the directory printed by `node dist/cli.js task tmp new --branch feat/CLAUDE-KIT-001` (its last line); never `mktemp -d`.
- Truth stays in the repository: evidence that justifies a result goes in your returned report or `tests/`.
- If you reach about two thirds of your context, stop and report what is done and what is left.

## Verification

```bash
cd /home/bcalmon/Projects/maestro-wt-phase8c
npx tsc && npx vitest run
node dist/cli.js ticket check
git status --short
```

## Expected output

Per item: files changed, red run and green run (counts), decisions taken where this briefing was silent, anything left or out of scope.
