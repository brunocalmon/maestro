## Role

executor

## Task

Write the analysis wiki of CLAUDE-KIT-002 and three ADRs. Documents only, no code.

Fill `OVERVIEW.md`, `REQUIREMENTS.md`, `ARCHITECTURE.md`, `METHODOLOGY.md`, `REFERENCES.md` and `adr/000-index.md` in `docs/tickets/CLAUDE-KIT-002/`. Write `docs/adr/0035-*.md`, `0036-*.md`, `0037-*.md` in the format of `docs/tickets/_template/adr/0001-decision-template.md`, status `PROPOSED`, each citing as origin a link to `docs/rfcs/config-agents-skills-docs-lifecycle.md`.

Decisions already taken (one per ADR; do not change them):

- ADR 0035: a new command `maestro config sync` detects `project.prog_lang`, `project.runtime`, `project.package_manager` and `project.test_framework` from files of the repository, fills only empty values, never overwrites a filled one (it reports the difference), keeps comments, and prints each change. A second run changes nothing. An unreadable config is not written.
- ADR 0036: a new read-only command `maestro context` prints one line per drift: an empty `project` value that can be detected, a filled one that differs from the detected one, a missing `agents` or `workflow` block, an unreadable config. It ends with one reminder line naming the command that fixes it. With no drift it prints nothing. Exit code 0.
- ADR 0037: a new hook on `session-start` runs `maestro context` and adds its output to the session context only when the event's `agent_type` is `maestro`. It never writes and never blocks; with no `maestro` binary it stays silent. That the event carries `agent_type` is an assumption from the Claude Code hooks reference, not verified live: say so in the ADR.

Detection must be defined exactly in ADR 0035 (which file and field gives which value). Base it on what this repository has (`package.json`, lock files, `tsconfig.json`); a value with no evidence stays empty.

Out of scope: the `system` block, `config show`, `doctor` changes, `framework` and `documentation_style`, agents, skills, docs reconcile, everything else in the RFC.

## Acceptance criteria

- Every `<...>` placeholder of the listed pages is replaced.
- `OVERVIEW.md` has binary acceptance criteria, each with how to verify it, and its Scope lists the files to change between backticks.
- The three ADRs have the six fields, one decision each, and real contracts (command output, hook input and output).
- `maestro ticket check --ticket CLAUDE-KIT-002` shows no `FAIL` caused by these files.

## Context

- `docs/findings/internal/FIND-INT-070-config-yaml-is-static.md`: the problem.
- `docs/rfcs/config-agents-skills-docs-lifecycle.md`, section "Config that lives": the origin.
- `src/config/schema.ts`, `src/config/write.ts`, `src/config/yaml.ts`: the config model and its writing rules.
- `src/cli.ts`: the commands. `resources/hooks/skills-project-session.md` and `resources/hooks/record-fresh-session.md`: the hook format.
- Documents are written in `en_US`. Wiki style: one concern per page, no noise, `INDEX.md` links every page. ADR status values: PROPOSED, ACCEPTED, REJECTED, SUPERSEDED.

## Constraints

- Edit only the files named in Task. Do not edit `INDEX.md`, `AUDIT.md`, `LOGBOOK.md`, `QUESTIONS.md`. Do not commit.
- Never read `.env` or print a secret.
- Record anything out of scope in your result instead of fixing it.
- Outward actions allowed: none.
- Temporary files: only in the directory printed by `maestro task tmp new --branch feat/CLAUDE-KIT-002` (its last line); never `mktemp -d`.
- Truth stays in the repository; `/tmp` holds only what may be lost.

## Verification

```bash
maestro ticket check --ticket CLAUDE-KIT-002
```

## Expected output

The list of files written, the `ticket check` output, and anything found out of scope.
