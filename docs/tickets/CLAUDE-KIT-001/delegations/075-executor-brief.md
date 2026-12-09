## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase6`.

## Task

Fix two defects of `guard-delegation-plan` and document what the workflow hooks still let through.

## Acceptance criteria

1. The `**Decision:**` value counts as approved only when it is the word `approved` (any letter case) alone, or followed by `,`, `.`, `;`, `:` or `—`, or by a space and then `by`, `on` or `per`. `approved-not`, `approved? no`, `approvedish`, `approved but not yet` and `not approved` do not count. Both the code in `src/guards/` and the refusal text say so. `approved`, `Approved, by Bruno` and `approved by the human on 2026-12-09` still count.
2. An `AUDIT.md` that is not a regular file (a FIFO, a device, a directory) is treated as unreadable (not approved) and never read: the hook does not hang. Check with `stat` before reading; do not open it first.
3. Tests that fail before the change: each decision value above, and a FIFO `AUDIT.md` (create it with `mkfifo` in a temporary directory) that is refused within a few seconds. Real files, no mocks.
4. `docs/workflow/enforcement-matrix.md` lists as still getting through, in the rows of the hooks they concern, each of these forms with its exact text:
   - `guard-push`: `git${IFS}push`, `bash <<< 'git push'`, `source <(echo git push)`, `$(echo git) push`;
   - `guard-ticket-branch` (shell commit): `env -C <dir> git commit -m x`;
   - `guard-destructive`: destructive commands run by interpreter code (such as `python3 -c "import os; os.system('...')"`) and `find . -delete`;
   - `guard-delegation-plan`: an approval line that is true but covers other work is not told apart; the decision wording rule of criterion 1.
   Check each against the code first (a probe in a temporary repository) and write only what is true; if one of them is in fact judged, leave it out and report it. ADR 0024 and the spec say the same where they describe the decision wording.
5. New patch version (`npm version patch --no-git-tag-version`); `npm run verify` exits 0.

## Context

`guard-delegation-plan` is `resources/hooks/guard-delegation-plan.md`, with its rules in `src/guards/run.ts` (`planObstacle`) and `src/guards/ticket-state.ts` (`orchestrationPlan`, `readRecord`). Today the match is `/^approved\b/i`. The test file is `tests/hooks-guard-delegation-plan.test.ts`. The repository language is English (`en_US`).

The hooks installed on this machine run on your own shell commands. Make every file change with the file edit tool (Edit or Write). Never write or patch a file with a shell here-document, a script or a redirection into the repository. Write logs only to a directory made with `mktemp -d`; do not delete directories recursively with force: leave them and report the paths.

## Constraints

Only this scope. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them. If a hook or a permission blocks an action, do not work around it, also not by using another tool for the same action: stop and report it.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 15 lines: files changed, each criterion pass or fail, test counts, anything from criterion 4 that you left out and why, temporary paths left behind, out-of-scope problems.
