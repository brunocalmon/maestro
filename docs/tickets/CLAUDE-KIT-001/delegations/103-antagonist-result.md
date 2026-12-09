# 103 antagonist result (recorded by the maestro from the hand-back; model output, not a decision)

Review of ADR 0028 and slices 1 to 4 (64c8c2e, fb5240e, e980796, 5a3bfd4), read only, with experiments in throwaway repos built from a fresh `dist/cli.js`. **Verdict: CHANGES_REQUIRED (3 FAIL high, 5 FAIL/WARN medium, several WARN low).** The guard and the S1/doctor surfaces mostly hold. `migrate` breaks its own rerun contract, a setup-then-migrate order deadlocks, and the ADR prose was damaged by the migration of this repository.

| Id | Sev | Where | Finding | Suggested fix |
| --- | --- | --- | --- | --- |
| C-1 | FAIL high | `src/docs/migrate.ts` M1 (`git status --porcelain`, untracked counts) and the order of M4/M5/M6 | Interrupted run then rerun. After a partial `git mv` or a failure in M6/M7 the tree is dirty, so M1 refuses the rerun. The contract in ADR 0028 and record 100 says "idempotent". The only recovery is a manual commit or reset. | Make M1 tolerate the moves of the plan itself (staged renames into the destination), or stage the whole plan atomically (compute all rewrites in memory, write once), or document and test the recovery path. Add a test that kills the run after M4. |
| C-2 | FAIL high | `src/docs/init.ts` (D1-D4) versus `migrate.ts` M3 (destination with content) | `setup` or `docs init` run on an old-layout repo creates `docs/tickets/`, `docs/findings/...`, `docs/README.md`; the following `migrate --dry-run` then reports collisions (M3) and refuses. Deadlock: init says run migrate, migrate says the destination has content. | Have `setup`/`init` refuse or only warn when the old layout is detected (point to `migrate`), or let M3 accept destinations that hold only the skeleton init writes (empty kinds, 3-line READMEs, the shipped template). |
| C-3 | FAIL high | `docs/adr/0028-docs-wiki-structure.md` lines 24, 26, 68-73, 147, 202, 207, 215-216, 266-267, 309, 314 | The migration rewrote the ADR's own prose. Examples: the layout block at line 147 now reads `docs/findings/` nested under `tickets/<ticket>/`'s sibling as `  docs/findings/` inside `<docs.root>/`, the "before" paths in the context section now cite the "after" paths, so the ADR no longer states what changed. The decision text is now partly self-contradictory. | Restore the ADR text from 64c8c2e (before the migration) and apply only the intended link relinks; exclude `docs/adr/` prose citing the old layout, or quote old paths in a form the text rules skip. |
| C-4 | FAIL medium | `migrate.ts computeRewrites` | Double processing: relative links are relinked first, then rule `findings/` is applied globally over the result, so a link already rewritten to `findings/internal/...` can be rewritten again in the text pass. `docs/README.md` links were corrupted this way in the migrated repo. | Apply text rules only outside spans already produced by the link pass (single pass with a tokenizer), and add a test with a link whose target contains `findings/`. |
| C-5 | FAIL medium | `README.md:17,24` | Two links still point at `docs/CLAUDE-KIT-001/`. README.md is not in the scan roots of `migrate`, so every user repo with a root README linking to tickets or findings is left with broken links. | Add `README.md` (and `CONTRIBUTING.md` if present) to the scan roots; fix this repo's README. |
| C-6 | WARN medium | `migrate.ts` M8 `loose` computed only when not dry-run | `--dry-run` prints an M8 line that is not what the real run would report (the loose-file check is skipped). The dry-run is not faithful to the run. | Compute M8 in both modes and print it as DRY. |
| C-7 | WARN medium | `ticket check` S1 versus R1 contract | Layout trouble is a WARN in S1 but FAIL for the old layout; other steps (R1) fail on the equivalent missing-path condition. The two contracts differ and the text in ADR 0028 says one contract with no dual path. | Align: either S1 FAIL for every layout violation, or state the WARN/FAIL split in the ADR and the check doc. |
| C-8 | WARN medium | `src/extensions/router.ts:85`, `resources/agents/maestro/behavior.md:67`, `resources/templates/delegations/briefing.md:45`, `resources/skills/ticket-verify/SKILL.md:41`, `resources/skills/delegate/SKILL.md:34`, `resources/hooks/skills-project.md:18`, `skills-project-session.md:17` | Shipped text still names root `findings/`. | Replace with `<docs.root>/findings/{internal,external,archived}/`. |
| C-9 | WARN medium | `docs/workflow/spec.md:573`, `docs/workflow/visuals/01-mini-world.svg`, `03-wiki.svg` | Still draw `docs/<ticket-id>/`. | Update to `docs/tickets/<ticket-id>/`. |
| C-10 | WARN low | `docs/workflow/ticket-commands.md:12` | "arrives in a later slice" is stale; the command exists. | Reword. |
| C-11 | WARN low | `migrate.ts` link parser | Links with `%` escapes or other schemes are skipped silently, and reference-style or angle-bracket forms are not reported. A user cannot tell which links remain unrelinked. | Print a count of skipped links in M6/M8. |
| C-12 | WARN low | `init.ts createLayout` | A read-only directory fails with EACCES after part of the tree was created, leaving a partial layout. Rerun is safe (idempotent) but the failure message does not say what was created. | Check writability first, or list the created paths in the error. |

## Sound (PASS)

- `guard-docs-layout`: file-tool forms (Write, Edit, MultiEdit, NotebookEdit), shell creations (`touch`, `mkdir`, redirects, `cp`, `mv`, `tee`), accepted names from `acceptedNames`, no false positive on files inside the ten kinds or on `docs/README.md`. The enforcement matrix (`docs/workflow/enforcement-matrix.md:87`) states the known limits (FIND-INT-001: indirect creation through scripts or interpreters is not seen).
- `docs init`: idempotent on rerun, refuses when a kind is a file or a symlink to a file, copies the template (D3) and writes `docs/README.md` (D4) once.
- `ticket check` S1 and `maestro doctor` give a FAIL with `maestro docs migrate --dry-run` in the old layout and are clean in the migrated layout. This repository's own `ticket check` ends `10 OK, 0 WARN, 0 FAIL`.
- `ticket init` creates under `<docs.root>/tickets/<ticket>/`.
- `migrate --dry-run` writes nothing (verified by `git status` and file hashes) and exit codes and DRY/OK/FAIL prefixes match the ADR for the cases tried: dirty tree, unknown root folder, loose file, ticket-pattern folder without INDEX.md, destination with content.
- Substring rewrites respect the start lookbehind and end lookahead for the cases tried (`xfindings/`, `findings.md`, `findings-x/`).

## Broken relative links since 64c8c2e~1

Script over `git archive` of both trees: 1 broken before, 7 after. Of the 6 new: 2 real (`README.md:17,24`, see C-5), 1 false positive (a link inside a code sample), 3 template placeholders. Only C-5 needs a fix.

## Records versus code

099, 100 and 101 describe the commands accurately except: 100 says "idempotent" (see C-1), and the LOGBOOK entry for slice 2 says the guard-less hints print only for non-silent guards, which matches the code.

## Not checked

Submodules (migrate uses `git ls-files`, which lists a submodule as a gitlink; behaviour not exercised), CRLF-heavy trees beyond a single file, `docs.adr` outside `docs.root` beyond reading the code, nested `docs.root` deeper than two levels, full `npm run verify`, mutation testing.
