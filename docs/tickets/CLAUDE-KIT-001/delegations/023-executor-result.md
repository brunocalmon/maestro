## Summary

All nine tasks of brief 023 are done in `/home/bcalmon/Projects/maestro-wt-phase3`. Nothing was committed or pushed. The only git operation that changed the index was the `git mv` of FIND-INT-007.

- ADRs 0010–0018 rewritten in `docs/adr/`; 0019 and 0020 created. All are `PROPOSED`. The 0014 title is now "Post-merge Sentinel without a daemon".
- Created `docs/adr/README.md` (index, numbering, format, status values, D-N / D / ADR mapping; next ADR is 0021) and `docs/workflow/enforcement-matrix.md` (43 rows, today and planned kept apart).
- `docs/tickets/CLAUDE-KIT-001/adr/000-index.md` now links to `../../adr/`. The sync rule is kept, extended from three places to four because `docs/adr/README.md` also carries the status.
- Updated `REQUIREMENTS.md` (criteria for phases 1–9 and global, in English), `ARCHITECTURE.md`, `REFERENCES.md`, `INDEX.md`, `OVERVIEW.md` and `docs/README.md`.
- FIND-INT-007 marked fixed and moved to `docs/findings/archived/`. FIND-INT-009 stays open for the `src/extensions/router.ts` comment only. In `FINDINGS.md` only those two rows changed.

## Verification

```
files: 23 relative links: 88 broken: 0
RF 28 RNF 15 total 43 unique 43
0010 … 0020 (11 files): headings ok | fm PROPOSED True | section PROPOSED True
search for other tool and local model names in docs/workflow/*.md and docs/adr/: no matches
```

The "today" `hook` and `check` rows are RNF-03 (`resources/hooks/guard-secrets.md`, partial) and RNF-02 (`src/setup/layout.ts` and `src/doctor/maestro.ts`, partial). `npm run verify` was not run; the brief did not ask for it and only documents changed.

`git status --short`:

```
 M docs/tickets/CLAUDE-KIT-001/{ARCHITECTURE,FINDINGS,INDEX,OVERVIEW,REFERENCES,REQUIREMENTS}.md
 M docs/tickets/CLAUDE-KIT-001/adr/000-index.md
 M docs/README.md
 M docs/adr/0010 … 0018 (9 files)
RM docs/findings/internal/FIND-INT-007-….md -> docs/findings/archived/FIND-INT-007-….md
 M docs/findings/internal/FIND-INT-009-adr-numbering-spec-0019-vs-0025.md
?? docs/adr/0019-antagonist-mandatory-by-default.md
?? docs/adr/0020-adr-location-and-format.md
?? docs/adr/README.md
?? docs/workflow/enforcement-matrix.md
```
(Lines for sibling files are collapsed here.)

## Notes

1. **Q14 is no longer open.** The brief says it is, but `QUESTIONS.md` records answer "A" (human approval alone closes the gate; the skip is recorded in `AUDIT.md` with its reason). ADR 0019 does not decide it: it names Q14 and points to spec §5.4, without calling it open. You may want to add the rule to ADR 0019. `REQUIREMENTS.md` (Phase 7 note) and the status table in `docs/adr/README.md` already reflect it.
2. `AUDIT.md`, Phase 3 plan, still says FIND-INT-009 is closed and archived and the `router.ts` comment corrected. Q15 supersedes that; I did not edit it.
3. Spec §5.3 reaches `ACCEPTED` through the Maestro (9 x PASS) plus the human; the ticket's ADR index says only the human moves it, at the phase gate. Both texts are kept, each in its own place.
4. `resources/agents/maestro/behavior.md` still offers an external CLI subprocess route and ad-hoc agents, against D10 and D11. This is a candidate finding.
5. `resources/hooks/protect-authorship.md` says a `commit-msg` git hook strips trailers, but `scripts/git-hooks/` has only `pre-push`. Candidate finding.
6. `.claude/agents/maestro.md` is tracked (commit `1abd343`), although `LOGBOOK.md` and the task prompt say it is not committed. Please check.
7. Gaps in the task prompt:
   - Its starting table promises a schema check for test data that none of the 14 `ticket check` verifications implements. The matrix says so under RNF-08.
   - Verification 4 still puts ADR files in the ticket folder; Q9 says it follows the configured location.
   - No phase delivers `scripts/init-agent-env.sh` from spec §5.1 (RF-02).
8. The Phase 1 criterion requires `docs/tickets/CLAUDE-KIT-001/inventory-claude-only.md`, which is not in the Wiki folder.
9. Matrix judgements to review: RF-04, RNF-01, RNF-10 and RNF-12 are planned `not covered`. RF-05, RF-14 and RF-15 are `guidance` today because of installed skills (`grilling`, `tdd`).
