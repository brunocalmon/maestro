## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase5`.

## Task

Fix the defects below in how `setup` and `doctor` handle `.maestro/config.yaml` and the maestro's tool list, and correct two documents.

1. These make `setup` or `doctor` throw: `workflow: !!set {a, b}`, `workflow: !!omap [a: 1]`, `agents: !!set {maestro}`; `.maestro/config.yaml` being a directory; the file not being readable (mode 000).
2. A `.maestro/config.yaml` that is a dangling symlink makes `setup` write to the link target, which can be outside the project.
3. In `src/agents/project.ts`, `toListed` and `WITHOUT_ANTAGONIST` read the same tool item in two different ways. With a `maestro.subagents` list, `["Agent(executor), Read, Bash(git *)"]` becomes only the narrowed `Agent(...)`, and `["Agent(executor, antagonist), Read"]` is left unchanged. Neither path narrows `Task(executor, antagonist)` or `Agent (executor, antagonist)`.
4. `docs/workflow/enforcement-matrix.md`, row RF-10, says `workflow.antagonist.mandatory` changes only what `setup` and `doctor` accept and report. It also changes the generated maestro definition (see spec §5.11).
5. `docs/adr/0021-subagent-list-replaces-defaults.md`: the Decision is two paragraphs, while `docs/adr/README.md` asks for one precise and verifiable sentence; the record that `setup` persists for the generated files is described with no real payload.

## Acceptance criteria

1. None of the inputs in item 1, nor any other tagged block value you find that throws the same way, makes `setup` or `doctor` throw. Each is reported with what is wrong, the file is left as it is, `setup` does its other steps and `doctor` writes nothing.
2. With a dangling `config.yaml` symlink, nothing is created at its target; `setup` and `doctor` report it. A symlink to an existing file behaves as it does today.
3. One shared reading of tool items serves both paths. On both, whatever the form (`Agent` or `Task`, with or without a space before the parenthesis, one tool or several in one item): no name outside the allowed ones stays allowed, and no other tool is dropped or altered.
4. The RF-10 row, the spec and the code agree.
5. The ADR 0021 Decision is one sentence, no rule it states is lost or changed (the rest may move to another section), and it shows the persisted record as produced by running the code. Status stays `PROPOSED`.
6. Each code defect has a test that you saw fail before the fix. New patch version; `npm run verify` exits 0.

## Context

`src/config/yaml.ts` has `loadConfig`, which returns data or a reason and is meant never to throw. `src/config/write.ts` backfills the file; `src/setup/run.ts` calls it. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/`. The repository language is English (`en_US`). Use real files in temporary directories in tests, no mocks.

## Constraints

Only this scope. Do not add, remove or rename config keys. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them. If a hook or a permission blocks an action, do not work around it: report it.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 20 lines: files changed, each criterion pass or fail, test counts, choices you made that the briefing did not settle, out-of-scope problems.
