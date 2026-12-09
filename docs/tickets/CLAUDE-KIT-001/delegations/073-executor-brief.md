## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase6`.

## Task

Bring the workflow documents in line with the enforcement hooks that now exist, and record three decisions as ADRs. Documentation only.

## Acceptance criteria

1. `docs/workflow/enforcement-matrix.md` and `docs/workflow/spec.md` agree with the code for every hook in `resources/hooks/`: level (hook, check, guidance), when it acts, and what gets through. No statement still presents as future, optional or unverified something that is delivered, or as delivered something that is not. Verify claims against `src/` and `resources/hooks/`, not against other documents.
2. Three new ADRs in `docs/adr/`, in the format of `docs/adr/README.md`, status `PROPOSED`:
   - `0022`: each workflow guard is a small hook script that calls `maestro guard <name>`, with the rules in TypeScript and the same config reader as `setup` and `doctor`; when `maestro` is missing or the call fails, the action goes through with a warning. Alternative evaluated: everything in shell, with fragile YAML and front matter parsing.
   - `0023`: an `ask` decision is a real confirmation prompt in permission modes `default`, `acceptEdits`, `auto` and `dontAsk`, and a refusal in `bypassPermissions`, `plan` and a missing or unknown mode; a push asks in mode `local`, decided by the ticket's `INDEX.md` mode, else `workflow.mode`, default `local`, only with `workflow.enabled`; a push from a repository outside the project also asks. Accepted limits: software set up to answer prompts can approve; the current branch is judged, not the one named in the command. Alternatives: always refuse; always prompt in every mode.
   - `0024`: `guard-delegation-plan` refuses a delegation to a workflow subagent on a ticket branch until `AUDIT.md` records an approved orchestration plan; the model is not checked. It extends ADR 0017.
3. Each ADR states real limits and a validation criterion that names existing tests. `Contracts and payloads` holds real payloads taken from the code or tests, or `Not applicable` with the reason. The on-screen appearance of the prompt has not been observed by anyone yet; say so where it matters.
4. `docs/adr/README.md` lists the three, and its "next ADR" and the sentence about which ADRs have no spec number are updated.
5. All relative links in the files you touch resolve. `npm run verify` exits 0.

## Context

The repository language is English (`en_US`). The relevant code is `src/guards/`, `src/hooks/claude-code.ts`, `src/config/workflow.ts` and `resources/hooks/`. Write plainly and briefly; state limits as limits.

The hooks installed on this machine run on your own shell commands. Make every file change with the file edit tool (Edit or Write). Never write or patch a file with a shell here-document, a script or a redirection into the repository. Write logs only to a directory made with `mktemp -d`.

## Constraints

Only this scope. Change nothing under `src/`, `resources/`, `tests/`, `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them. If a hook or a permission blocks an action, do not work around it, also not by using another tool for the same action: stop and report it.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 15 lines: files changed, each criterion pass or fail, statements you found wrong and corrected, out-of-scope problems.
