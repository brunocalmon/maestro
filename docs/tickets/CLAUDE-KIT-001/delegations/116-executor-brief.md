## Role

executor

## Task

Correct the findings of `delegations/115-antagonist-result.md`. Tests first (red, then green) for every change in `src/`. Reproduce each one before fixing it.

- **A1.** Within an entry, the **last** `Records:` line is the one judged, by `ticket check` (L2, L3) and `stop-logbook`. Test the path the message asks for: an invalid or moved path, then a new line appended to the same entry, clears the warning and the hook allows.
- **A2 (undo, do not patch).** Remove the listing of the skills source before approval that step 114 added: nothing fetches the source before the person approves. The plan shows the command with `--skill *` again and says, in the plan text, that a skill whose name clashes with a folder the person already has is skipped. The install keeps skipping the clashing skill. Correct the comments in `src/skills/install.ts`, `src/setup/run.ts` and `src/approval/plan.ts` so they state that exception. Test: a second `setup` calls nothing on the source before approval.
- **A3, A4.** Links written from the repository root (`/docs/…` and `docs/…`) work both in `adr/000-index.md` and as ADR origins. State in `docs/workflow/ticket-commands.md` and ADR 0028 that a URL does not count as origin.
- **A5.** `Records:` accepts a Markdown link (its target is the path) and `path#anchor` (the file is checked).
- **A6.** The `stop-logbook` row of `docs/workflow/enforcement-matrix.md` describes the `Records:` rule.

Update the documents, skill or rules texts that describe a rule you change.

**Then, last:** one version bump (`npm version patch --no-git-tag-version`, to 2.1.112) after your last edit under `src/` or `resources/`, and `npm run verify` until green.

## Acceptance criteria

- Each item behaves as written, with a test.
- `npm run verify` green; `node dist/cli.js ticket check` in this repository: 0 FAIL, and any WARN explained.

## Context

- `src/ticket/records.ts`, `src/ticket/check.ts`, `src/guards/run.ts`, `src/setup/run.ts`, `src/skills/install.ts`, `src/approval/plan.ts`, `tests/ticket-records.test.ts`, `tests/hooks-stop-logbook.test.ts`, `tests/skills-conflito.test.ts`.
- The diff of step 114: `git show 1ed3b3e`. Real git repositories in tests, no mocks. Documents in `en_US`.

## Constraints

- Allowed files: `src/`, `tests/`, `resources/`, `docs/workflow/`, `docs/adr/0028-docs-wiki-structure.md`, `package.json`, `package-lock.json`, `.version-checksum.json` (bump only). Nothing else.
- Do not run `maestro setup` on this repository.
- Do not commit, stage, push or open a PR. No mention of an AI anywhere.
- Outward actions allowed: none.
- Temporary files: only in the directory printed by `node dist/cli.js task tmp new --branch feat/CLAUDE-KIT-001` (its last line); never `mktemp -d`.
- If you reach about two thirds of your context, stop and report what is done and what is left.

## Verification

```bash
cd /home/bcalmon/Projects/maestro-wt-phase8c
npm version patch --no-git-tag-version
npm run verify
node dist/cli.js ticket check
git status --short
```

## Expected output

Per finding: files changed, red run and green run (counts), existing tests changed and why, decisions taken where this briefing was silent, anything left.
