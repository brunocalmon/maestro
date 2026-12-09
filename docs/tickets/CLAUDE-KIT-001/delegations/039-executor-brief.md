## Role

Executor. You run checks and report what you observe. You have no earlier context. Repository: `/home/bcalmon/Projects/maestro-wt-phase4` (called REPO below).

## Task

1. Run `npm run build` in REPO. Then run the end-to-end check in a new blank project.
2. Check the relative links of the Markdown files under `docs/tickets/CLAUDE-KIT-001/`, `docs/workflow/`, `resources/templates/`, `resources/skills/` and `resources/how-to/`.
3. Compare the file list and the `##` headings of `docs/tickets/CLAUDE-KIT-001/` with `resources/templates/`.

## Acceptance criteria

End-to-end check. Report PASS or FAIL for each, with the command output that shows it:
- E1: `setup` on a blank project creates `docs/_template/` (with `delegations/`), `how-to/`, the skills `ticket-init`, `ticket-analyze`, `ticket-tdd`, `ticket-verify`, `delegate` under `.claude/skills/`, and `maestro`, `executor`, `antagonist` under `.claude/agents/`, all three declared in `.maestro/config.yaml`. The `workflow` block is in the instruction file.
- E2: a second `setup` changes no file and duplicates no block (compare a checksum list of all files before and after).
- E3: after you append a line to one template and one projected agent, `setup` keeps both edits.
- E4: change the `description` of that agent in `.maestro/config.yaml`, run `setup`: the edited agent file is kept and the new projection is in a quarantine location (report the path).
- E5: `doctor` reports WARN for the divergences and writes no file (checksum list before and after).

## Context

CLI: `node REPO/dist/cli.js`. `setup` reads approval as JSON on standard input. It downloads third-party skills from the network, and it writes where `HOME` and the working directory point.

Run every `setup` and `doctor` like this, from inside the blank project:

    echo '{"approved": true}' | env -i HOME="$TMPHOME" PATH="$PATH" node REPO/dist/cli.js setup --target claude-code

`TMPHOME` and the project are two new directories made with `mktemp -d` under your scratchpad. Initialise the project with `git init` first.

## Constraints

Never run `setup` or `doctor` in REPO or with the real `HOME`. Do not edit, create or delete any file in REPO (the build output in `dist/` is the exception). No global installs. Do not commit or push. Never print environment variables or the content of `.env` or `.zshrc`. If a command is refused or cannot run isolated, stop and report it.

## Verification

Each PASS or FAIL cites real output. `git -C REPO status --short` at the end shows only `docs/tickets/CLAUDE-KIT-001/delegations/039-executor-brief.md`.

## Expected output

At most 40 lines: E1 to E5; broken links as `file -> target`; files and headings that differ between the wiki and the templates; anything unexpected, including files `setup` wrote under `TMPHOME`.
