# Step 126 — executor: fix the findings of round 2 of Phase 9

## Role

executor

## Task

Worktree `/home/bcalmon/Projects/maestro-wt-phase8c`, branch `feat/CLAUDE-KIT-001`.
Fix the findings F1 to F7 below, test first. This is the last correction before the last
verification, so reproduce each one before fixing it.

- F1. `C6` (`src/ticket/record-checks.ts`) starts a delivery only at `Round 1`, but
  `resources/skills/delegate/SKILL.md` says round numbers run on across the ticket and the
  3-round limit counts per delivery. Make the code follow the skill: group rounds by the
  delivery named in the heading (heading forms in this ticket's `AUDIT.md`; read it for the
  format only). Rounds 1 to 4 over three deliveries, all sound, must pass; a fourth round
  of one delivery without an earlier `ESCALATE_TO_HUMAN` must fail.
- F2. `setup` never rewrites a delivered template (`src/setup/templates.ts`), so a project
  set up before 2.1.116 gets new tickets that fail `C10` (old `INDEX.md` without the
  `NEXT-SESSION.md` link). After the fix, `setup` then `ticket init` then `ticket check` on
  such a project has no `FAIL`, and a template the person edited is never overwritten.
  Update the installed `docs/tickets/_template/INDEX.md` of this repository too, by hand.
- F3. `C4` asks for a row only for ADRs with `ticket: <id>` in front matter, which the ADR
  template (`resources/templates/adr/`) lacks and no skill asks for. Make a template-made
  ADR of the ticket that is missing from the index fail.
- F4. `status` `APPROVED` to `DONE` is satisfied by any earlier `APPROVED` round. Require the
  last round of each delivery judged strictly to be `APPROVED`; old records stay under the
  `checks_from` cut-off.
- F5. The default test lint pattern `id-test` fails `./grid-testing`. Bound the default so
  that only the whole token matches. Do not change what a person's own pattern means.
- F6. `docs/workflow/enforcement-matrix.md` row RF-08 is stale; `maestro doctor --help`
  must say it runs the ticket check and can exit 1 for it.
- F7. Fix: a `##` finding heading is not seen; a `###` subheading inside a finding is judged
  as a finding; a link in an indented code block or multi-line code span fails `C3`; an
  empty result file satisfies `C11`; `002-Executor-brief.md` is silently not judged. One
  that needs a large change is recorded in `docs/findings/internal/` instead, with the reason.

ADR: `docs/adr/0030-ticket-check-judges-records-with-a-cut-off.md` holds two subjects. Keep
the cut-off and `C6`, `C11` to `C14` in 0030 (`ACCEPTED`). Move "Extension: checks of the
wiki and the repository" to a new ADR 0031, status `PROPOSED`, with the same section
structure and an origin, listed wherever 0030 is listed. Correct both for F1, F3, F4, F5.

## Acceptance criteria

- F1 to F5 and F7 each have a test seen failing before the change.
- Spec, `docs/workflow/`, skills, templates and help agree with the code.
- `npm run verify` exits 0.
- `node dist/cli.js ticket check` here has no `FAIL` other than `C11` for this step and `C6`
  "needs a round with VERDICT: APPROVED", which only the last verification can clear.

## Context

`docs/tickets/CLAUDE-KIT-001/delegations/125-antagonist-result.md`, `src/ticket/`,
`src/setup/templates.ts`, `resources/`, `docs/adr/0029-*.md` and `0030-*.md`. A change in
`src/` or `resources/` needs the version bump `scripts/check-version-checksum.mjs` asks for.

## Constraints

No commit, no push, no GitHub write, no `maestro setup` on this repository or worktree, no
change to `REQUIREMENTS.md`, `AUDIT.md`, `LOGBOOK.md` or other delegation records. Do not
rewrite old records. No `npx`. Temporary files only in the directory printed by
`node dist/cli.js task tmp new --branch feat/CLAUDE-KIT-001`; never `mktemp -d`.

## Verification

`npm run verify`; `node dist/cli.js ticket check`; the reproductions of F1 to F5 in a
temporary project, after the fix.

## Expected output

Files changed; per finding the test and its state before and after; output of the
reproductions and of `ticket check` here; every choice this text does not settle; what you
could not do.
