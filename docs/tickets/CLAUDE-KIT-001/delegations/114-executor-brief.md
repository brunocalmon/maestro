## Role

executor

## Task

Correct the findings of the review in `delegations/113-antagonist-result.md`. Tests first (red, then green) for every change in `src/`. Reproduce each one before fixing it.

- **F1 (the main one).** An ADR belongs to the ticket when the ticket's `<docs.root>/tickets/<ticket-id>/adr/000-index.md` links it **or** its front matter has `ticket:` with the id. K1 and K2 must work with an ADR made from the delivered template (`resources/templates/adr/0001-decision-template.md`), which has no front matter; check whether the document reader is what drops such files. Build the test ADRs from that template, not by hand. Keep `adr_origin_from`.
- **F2.** An origin counts only when the linked or written RFC or discussion file exists, and not when it sits in an HTML comment or a code fence. CRLF front matter is read like LF.
- **F3.** L3 checks the paths of the last dated entry only.
- **F4.** A `Records:` line is valid when it is `none: <reason>` or lists only existing files; `nothing`, `n/a`, `pending` fail L2 and are refused by `stop-logbook`. The hook still blocks once and never loops. A `##` subheading inside an entry stays as it is.
- **F5.** `docs migrate` resume accepts a mode-only change on a rewritten file, as ADR 0028 says (modes are not compared). A content change is still refused.
- **F7.** On a skill name clash, the command shown in the plan is the command that runs.
- **F8.** `fetch-depth: 0` on the checkout of each job of `.github/workflows/ci.yml` that runs the tests.
- **F9.** ADR 0028: add `workflow.docs.adr_origin_from`; say the PRD is created during `ticket-init` of a new task, as the skill does; list issue in one place only, matching the code.
- **F6** is not fixed here: record it as `docs/findings/internal/FIND-INT-079-<slug>.md` (same table format as the others, priority low) with its row in `docs/tickets/CLAUDE-KIT-001/FINDINGS.md`.

Update `docs/workflow/ticket-commands.md`, `spec.md` and the skill or rules text where they describe a rule you change.

**Then, last:** one version bump (`npm version patch --no-git-tag-version`, to 2.1.111) after your last edit under `src/` or `resources/`, and `npm run verify` until green.

## Acceptance criteria

- With an ADR copied from the delivered template and linked in the ticket's index: K1 warns without an origin, is OK with one, and K2 is OK when it cites the accepted RFC.
- Every other item above behaves as written, with a test.
- `npm run verify` green; `node dist/cli.js ticket check` in this repository: 0 FAIL, and any WARN explained.

## Context

- `src/ticket/check.ts`, `src/ticket/records.ts`, `src/docs/migrate.ts`, `src/skills/install.ts`, `src/skills/executor.ts`, `tests/ticket-records.test.ts`, `docs/adr/0028-docs-wiki-structure.md`.
- Methodology: `docs/tickets/CLAUDE-KIT-001/METHODOLOGY.md`. Real git repositories in tests, no mocks. Documents in `en_US`.

## Constraints

- Allowed files: `src/`, `tests/`, `resources/`, `docs/workflow/`, `docs/adr/0028-docs-wiki-structure.md`, the new finding file and `FINDINGS.md`, `.github/workflows/ci.yml` (F8 only), `package.json`, `package-lock.json`, `.version-checksum.json` (bump only). Nothing else.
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
