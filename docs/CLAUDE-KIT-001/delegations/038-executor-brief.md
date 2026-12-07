## Role

Executor. You edit texts that `maestro setup` delivers to a user's project, to fix the defects below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase4`.

## Task

`sk/` is `resources/skills/`. Keep each fix short.

A. `resources/how-to/local.md`, `docker.md`: the header note contains `<command>` and `<...>`, so a filled runbook still counts as having placeholders. A filled runbook must be able to satisfy the rule; make the wording in the runbooks, `sk/delegate/workflow-rules.md` and `sk/ticket-verify` agree.
B. `sk/ticket-verify` and the commit rules: only the draft PR is pushed. After the evidence and verdict are recorded, and after each review round, commit and push (`full`); nothing may be unpushed before the PR leaves draft or is merged.
C. `sk/ticket-init`, tracked-kit check: also cover `.claude/settings.json`, `.maestro/` (hooks and config; not its ignored state), `CLAUDE.md` and `AGENTS.md`. Check in `src/setup/` which paths setup really writes and which it ignores, so the check does not stop a correctly set up project.
D. Follow-up branch for records after the merge: name it `chore/<ticket-id>-records`, say when and where it is created, who commits it (also for Sentinel runs), when its PR opens, and that it is an exception to one PR per ticket.
E. Runbooks: loading `.env` must fail with a visible message when `.env` is absent, and must not leave empty variables unnoticed. Keep it printing no value. Try the command in `sh` and `zsh` in a scratchpad directory with a dummy file.
F. `sk/ticket-init`: do not assume the remote is named `origin`.
G. Transition in `local` mode (shared rules, block, maestro behavior): the work counts as merged only when the ticket branch is contained in the default branch (`git merge-base --is-ancestor`); otherwise ask. Also carry the "no remote" exception of the unpushed check into the block and the maestro behavior.
H. `docs/workflow/enforcement-matrix.md`, rows RF-27, RF-10 and RNF-02 may be stale (agents and a rules block now exist). Correct only what the code shows.

## Acceptance criteria

- Each of A to H is fixed, or reported as not fixed with the reason.
- No new contradiction with `docs/workflow/spec.md` or between the delivered texts.
- The `workflow` block stays short, with no reference to this repository.
- One new patch version; `npm run verify` exits 0.

## Context

Delivered texts: `resources/{skills,agents,templates,how-to}` and `buildWorkflowBlock` in `src/extensions/router.ts` (test: `tests/workflow-block.test.ts`). `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`.

## Constraints

Only these items. Do not edit `docs/workflow/spec.md`, this repository's `AGENTS.md`, `CLAUDE.md`, `.claude/` or `.maestro/`. Do not run `maestro setup` on this repository or `$HOME`. Do not read any real `.env`. No global installs. Do not commit or push.

## Verification

`npm run verify` in the foreground, redirected to a scratchpad file; read the end. `git status --short`.

## Expected output

At most 25 lines: each item with fixed or not, the `.env` command and what `sh` and `zsh` printed, test counts, out-of-scope problems.
