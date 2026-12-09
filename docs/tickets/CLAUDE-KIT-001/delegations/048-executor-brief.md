## Role

Executor. You implement exactly the task below, test-first. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase5`.

## Task

Fix the defects below in how `maestro setup` and `maestro doctor` treat `.maestro/config.yaml`, and correct the texts listed at the end. Reproduce each defect before fixing it.

## Acceptance criteria

1. `agents.antagonist.tools` obeys the same forbidden tools as an antagonist entry of `maestro.subagents` (`src/agents/subagents.ts`). A declaration that lists one is treated like any invalid `agents.<name>` declaration: that agent is not written, `setup` says why and `doctor` warns.
2. Neither `setup` nor `doctor` throws on a config file with a YAML syntax error, a duplicate key, a scalar or list as the whole file, an alias to a missing anchor, or no content. Both name the file and the actual reason. `setup` does not modify a file it cannot read and writes no agent file from it; it still does its other steps and exits as it does today for an invalid block. `doctor` writes nothing.
3. A non-text item in `capability.skills` of a `maestro.subagents` entry refuses the list with a reason; nothing throws.
4. A file whose content goes into an agent definition (description, behavior, additional behavior, for the maestro and every subagent) must resolve, symlinks included, inside the project and must not be `.env` or `.env.*`. Otherwise it is refused the same way as a missing file, with the reason. The content is never printed.
5. `workflow.ticket.branch_prefix` accepts only letters, digits, `.`, `_`, `/`, `-`, with no `..` and not starting with `-` or `/`; empty stays valid. `workflow.docs.root` and `workflow.docs.adr` accept only the same characters, relative, with no `..` segment, not starting with `-`. Anything else takes the default and is reported like other invalid values.
6. A subagent name longer than 64 characters refuses the list, so no agent file is written.
7. In `maestro.subagents`, the name `executor` is allowed only for the executor role and `antagonist` only for the antagonist role.
8. With an empty `maestro.subagents`, `agents.antagonist.enabled: false` and `workflow.antagonist.mandatory: false`, the maestro's definition does not allow `antagonist` in its `Agent(...)` tool and says what it already says for a list with no antagonist. Adapt the wording so it does not claim that a list replaced anything.
9. ADR `docs/adr/0021-*.md`: its Decision holds only the decision about the list (and when the list needs an antagonist); the sentence on older config shapes and the point on `workflow.enabled` leave that section. Payloads and validation criteria match the code after your changes. ADRs 0011, 0015 and 0019 have `updated: 2026-12-08`.
10. `docs/workflow/spec.md` (§5.11, §5.12), `docs/workflow/enforcement-matrix.md` (RF-26 and any row touched by this) and `resources/skills/delegate/workflow-rules.md` state exactly what is enforced about a read-only antagonist: editing tools are refused when the agent files are generated; `Bash` can still write; MCP tool names are not checked; a hand-edited agent file is kept. The rules above are documented in the spec.
11. `docs/findings/internal/FIND-INT-033-*.md` is moved with `git mv` to `docs/findings/archived/`, with its status and fix, following `docs/findings/README.md`.
12. A test covers each of 1 to 8 with real files in temporary directories, and you saw each fail before the change. New patch version; `npm run verify` exits 0.

## Context

The code is in `src/config/`, `src/agents/`, `src/setup/` and `src/doctor/`. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`; bump once. The repository language is English (`en_US`).

## Constraints

Only this scope; do not add, remove or rename config keys, and do not warn about unknown keys. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Never print secrets. Do not commit or push. Report out-of-scope problems; do not fix them.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 20 lines: files changed, each criterion pass or fail, test counts, choices you made that the briefing did not settle, out-of-scope problems.
