# 060 — executor result: `guard-pr-draft`

Recorded by the maestro from the executor's report, then checked.

## Delivered (2.1.74)

- `resources/hooks/guard-pr-draft.md` and the `pr-draft` rule in `src/guards/`.
- `gh pr create` (and `new`) needs `--draft` on a ticket branch; `gh pr ready` needs `status: VERIFYING` or `DONE` and the record of the ticket's `mode` (Q37, Q38).
- Record formats stated in spec §7.6, `ticket-verify` and the `AUDIT.md` template.
- The shared shell parser now skips here-document bodies inside `$( )`, which also affects the commit guard.

## Choices the briefing did not make

- `mode` is read from the ticket's `INDEX.md`; a missing or unknown mode denies. Accepted by the maestro: `ticket-init` records it there.
- `VERDICT: APPROVED` must be the last non-blank line of the round; comments and fenced blocks are ignored.

## Not stopped

- `gh api`, the web UI, a person's terminal, `gh` aliases, script files, command names in variables, non-shell code.
- Detached HEAD, rebase, no ticket folder, missing or failing `maestro` (warns), hook timeout.
- A pull request named by number, branch, URL, `--head`, `-R` or `GH_REPO` is judged by the local branch: `gh pr ready 12` from `main` passes.
- The agent can write the records itself; an old approval or skip survives later code changes; the checklist may omit criteria.

## Reported out of scope

- `delegate/workflow-rules.md` does not state the format of the `skip verification` row.
- `npm ci` reports 16 audit vulnerabilities, 2 of them critical.

## Maestro check

- `npm run verify`: exit 0, 173 files, 1187 tests.
- Probe on a temporary repository with a linked worktree: 15 cases, all as expected.
