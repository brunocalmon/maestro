# Step 121 — executor: short coverage comment in the CI

Worktree: `/home/bcalmon/Projects/maestro-wt-phase8c`, branch `feat/CLAUDE-KIT-001`.

## Problem

`.github/workflows/ci.yml`, job `test`: the step "Post coverage as PR comment" pastes
the whole `coverage.txt` (every test name, ANSI escape codes, 50k to 80k characters)
and creates a new comment on every run. See the comments of PR 13:
`gh api repos/brunocalmon/maestro/issues/13/comments` (read only).

## Wanted

- One short comment: the coverage totals (statements, branches, functions, lines) as a
  Markdown table, plus the commit and a link to the run. No per-test or per-file
  listing, no ANSI codes.
- The same comment is updated on later runs (hidden HTML marker to find it), not
  appended. Look only for comments made by the bot itself.
- The same table goes to `$GITHUB_STEP_SUMMARY`.
- A failing test run still fails the step. Do not let a pipe hide the exit code.
- No new dependency. The `json-summary` reporter of vitest is enough.
- If running the suite twice (`npm run verify`, then the coverage run) cannot be
  avoided without changing `verify`, leave it and say so.

## Scope

Only `.github/workflows/ci.yml` and `tests/rename-ci-workflow.test.ts` (add assertions
for the new behaviour; keep the existing ones). Another agent is editing `src/`,
`docs/` and `package.json` in this worktree right now: do not touch them, do not run
`npm run build`, `npm run verify` or the full suite, do not change the version, do not
commit, push or comment on GitHub.

## Checks

- `npx vitest run tests/rename-ci-workflow.test.ts`.
- Run the comment script against a sample `coverage-summary.json` with a stubbed
  `github`/`context`, for both cases (no previous comment, previous comment), and
  report the rendered body. A real `json-summary` output may be produced from one
  small test file into a directory given by
  `node dist/cli.js task tmp new --branch feat/CLAUDE-KIT-001`; do not run
  `task tmp clean`.

## Return

Files changed, the rendered comment body, checks run with their results, what was
not checked.
