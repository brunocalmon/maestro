## Role

executor

## Task

Close the gap of FIND-INT-083 and report on Phase 8 (`REQUIREMENTS.md`, "Phase 8").

1. Write `docs/workflow/operating-guide.md`: how to use the kit, with two walkthroughs, an **empty project** and an **existing project**, from installing and `maestro setup` to a ticket started, checked and closed, and the docs and task commands a person needs. It says how to schedule the Sentinel (ADR 0014).
2. Include a section titled exactly `How the Maestro delegates`: the approved orchestration plan, the profiles and how a model is chosen, the briefing, clean sessions, what is recorded where, verdicts and rounds. It describes what the skills, hooks and config do today.
3. Link the guide from `docs/workflow/README.md` (and `README.md` if it has a documentation list).
4. Check that the documentation agrees with the code (criterion 2): `README.md`, `docs/workflow/`. Fix wrong documentation; report a code defect, do not fix it.
5. Run the Phase 1 search (criterion 3; `REQUIREMENTS.md`, global criterion 1; the terms used earlier are in the ticket `LOGBOOK.md` and delegation records). Classify every occurrence as justified or not; fix unjustified ones only inside the allowed files, report the others.

## Acceptance criteria

- Every command in the guide was really run, in temporary git repositories, with the CLI built from this worktree. A step that cannot be run here (needs GitHub, a live agent session, a real push) is marked in the guide as not run.
- No claim about a hook or a guard that the enforcement matrix or the code does not support.
- Links resolve; `npm run verify` green; `node dist/cli.js ticket check` in this repository: 0 FAIL.

## Context

- CLI: `node /home/bcalmon/Projects/maestro-wt-phase8c/dist/cli.js` (run `npm run build` first). `--help` on each subcommand.
- `docs/workflow/*.md`, `resources/skills/`, `resources/agents/`, `docs/adr/0014-sentinel-without-daemon.md`.
- `maestro setup` in a temporary repository: it asks for approval; pipe `{"approved": true}` only there. It may fetch skills from the network. Use a temporary `HOME` for those runs.
- Known limits to state honestly in the guide: FIND-INT-075 (only Claude Code), 081 and 082 (lock file and CLI path), in `docs/findings/`.
- Documents in `en_US`.

## Constraints

- Allowed files: `docs/workflow/`, `README.md`. Nothing else in the repository; nothing under `src/` or `resources/`, so no version bump.
- Never run `maestro setup` on this repository or on `/home/bcalmon/Projects/maestro`. Install nothing globally.
- Do not commit, stage, push or open a PR. No mention of an AI as author anywhere.
- Outward actions allowed: none.
- Temporary files and repositories: only under the directory printed by `node dist/cli.js task tmp new --branch feat/CLAUDE-KIT-001` (its last line); never `mktemp -d`. Do not remove it.
- If you reach about two thirds of your context, stop and report what is done and what is left.

## Verification

```bash
cd /home/bcalmon/Projects/maestro-wt-phase8c
npm run build && npm run verify
node dist/cli.js ticket check
git status --short
```

## Expected output

Files changed; the list of commands run with their exit codes; commands not run and why; documentation that disagreed with the code; code defects found; the Phase 1 search command, its hits and their classification; anything left.
