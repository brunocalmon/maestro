# 105 - executor result: old-layout lines restored after the migration, link check

Branch `feat/claude-kit-phase8`. Docs only: no code, no tests, no version bump. Nothing committed.

Rule applied (human decision): restore the pre-migration path only on a line that describes the old layout (says where something was, compares old and new, or quotes a path as it was). Live references stay rewritten. The source of truth for each original line is `git diff 5a3bfd4~1 5a3bfd4 -M` and `git show 5a3bfd4~1:<old path>`. A line that cites a file by path, or lists a scope, is a live reference and was not touched even when it sits in a past briefing.

## Lines edited

| File | Lines | Restored | Why |
|---|---|---|---|
| `docs/findings/internal/FIND-INT-062-docs-root-does-not-define-the-wiki-structure.md` | 7 (Target), 8 (Evidence), 10 (Definitive fix) | `findings/` for `docs/findings/` | The finding says `findings/` sat at the repository root, outside `docs/`; line 10 read "`docs/findings/` under `docs/findings/`". |
| `docs/tickets/CLAUDE-KIT-001/FINDINGS.md` | 71 (FIND-INT-062 row) | `findings/` outside `docs/` | Same description of the old layout. |
| `docs/tickets/CLAUDE-KIT-001/QUESTIONS.md` | 30 (Q65 heading), 431 | `findings/`; `docs/CLAUDE-KIT-001/` | The question asks where `findings/` goes; 431 says where the wiki stays, a decision about the old path. (The Alternative B line already reads `findings/`.) |
| `docs/tickets/CLAUDE-KIT-001/delegations/006-executor-result.md` | 105 | `findings/` at repo root | "at repo root ... outside the stated scope" is false for `docs/findings/`. |
| `docs/tickets/CLAUDE-KIT-001/delegations/009-executor-result.md` | 74 | `findings/README.md`, `findings/internal/FIND-INT-005-...` | "Outside `docs/` and `resources/`" is false for the new paths. |
| `docs/tickets/CLAUDE-KIT-001/delegations/098-executor-brief.md` | 18 | Q65 `findings/` under `docs/findings/` | Quotes the decision as taken. |
| `docs/tickets/CLAUDE-KIT-001/delegations/100-executor-result.md` | 10, 12, 23, 27, 33 | `findings/`, `findings/(internal|external|archived)/` | They describe the rewrite rules of the old root `findings/` ("root findings/", "so `docs/findings/` stay" next to `docs/findings/`), and line 33 quotes the before and after of the ADR. Line 12 keeps `docs/findings/` in "so ... `docs/findings/` stay". |
| `docs/tickets/CLAUDE-KIT-001/delegations/101-executor-result.md` | 9, 28 | tracked/untracked root `findings/` | The WARN case is the root `findings/`; the rewritten text said the new folder warns. |
| `docs/findings/internal/FIND-INT-019-portuguese-text-left-in-repository.md` | 8 (Evidence) | `findings/` (9) | A grep count by directory, `findings/` and `docs/` as separate buckets in 2026-12-07; the new path overlaps `docs/` (7). Target (line 7) is a live pointer, left as is. |
| `docs/tickets/CLAUDE-KIT-001/LOGBOOK.md` | 1012, 1023, 1027, 1034 | `findings/` moves to `docs/findings/{...}`; "still at `docs/CLAUDE-KIT-001/`"; M4/M5 of `findings/`; tracked root `findings/` | Phase 8 entries that describe the old layout or compare old and new. |

Also entry added to LOGBOOK.md (2026-12-09, Phase 8 item 9).

## Reviewed and left as they are

- `AUDIT.md` line 345 ("outside `docs/tickets/CLAUDE-KIT-001/` and `docs/findings/`"): still true for the real locations, a live reference, not a statement about the layout.
- Delegation records 003, 005, 006 brief, 010 brief, 021, 023, 026, 027, 042, 043, 048, 072, 093, 096, 096b: file citations or scope lists; none says old, before or was about the layout. 021 result line 29 ("names the old internal/ path") cites 009 by its live path.
- `docs/findings/archived/FIND-INT-006/013/016/017/018`, FIND-INT-063, ADR 0010 and 0027, LOGBOOK lines 146, 147, 158, 300, 312, 322, 330, 490, 497: citations of files that exist at the new path.
- ADR 0028: already restored by C-3 (record 104); its dry-run rewrites are the known limit written in its Trade-offs.
- README.md: the migration commit did not change it; no old-layout line.
- Record 104 describes the candidates by their new paths on purpose; unchanged.

## Link check

Checker run over `docs/**/*.md` and `README.md` (relative `](...)` links outside fences and code spans, anchors and schemes skipped). Result: 1 unresolved link outside code spans, and 8 in-code-span matches of a crude pattern.

| Location | Target | Verdict |
|---|---|---|
| `docs/tickets/_template/ARCHITECTURE.md:17` | `visuals/<file>.svg` | False positive: template placeholder. |
| `docs/tickets/_template/ARCHITECTURE.md:10` | `visuals/file.svg` | False positive: code span (example). |
| `docs/tickets/_template/adr/000-index.md:4` | `../../../adr/NNNN-<slug>.md` | False positive: code span with placeholders. |
| `docs/workflow/spec.md:356` | `visuals/file.svg` | False positive: code span (sample), the one old break noted in AUDIT.md. |
| `docs/tickets/CLAUDE-KIT-001/delegations/100-executor-result.md:11` | `t` | False positive: `](t)` inside inline code. |
| `docs/tickets/CLAUDE-KIT-001/delegations/104-executor-result.md:13` | `t` | False positive: same. |
| `docs/tickets/CLAUDE-KIT-001/REFERENCES.md:14` | `../../adr/README.md` | Not broken: the target exists; matched only by my span pattern. |
| `docs/workflow/spec.md:386`, `:763` | `enforcement-matrix.md`, `../adr/0024-delegation-needs-recorded-plan.md` | Not broken: both targets exist; matched only by the span pattern (a `](` inside backticks on a long table line). |

Real breaks: none, so no link fix was needed.

## Checks

- `node dist/cli.js ticket check`: 10 OK, 0 WARN, 0 FAIL (run after the edits).
- `node dist/cli.js docs migrate --dry-run` in this tree stops at M1 (dirty tree, as expected). Run on a clean copy of the same tree it prints `OK M2 already in the new layout`. It still lists "would rewrite" for the restored old-path lines (ADR 0028, QUESTIONS 431, LOGBOOK 1023, 009 line 74, 100, 103): a rerun of the tool would rewrite them again, the limit stated in ADR 0028 Trade-offs (record 104, C-3). Do not run `docs migrate` again on this tree.
