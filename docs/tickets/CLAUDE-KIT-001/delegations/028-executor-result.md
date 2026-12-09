## Summary

I applied Q17 to the five places. Nothing is committed or staged.

All paths are under `/home/bcalmon/Projects/maestro-wt-phase3/`.

1. `docs/workflow/spec.md` §5.4: added the override rule after the skip rule. It also states that a mandatory Antagonist's verdict cannot be overridden this way.
2. `docs/workflow/spec.md` §10, L13: the undefined format now covers a skip or an override.
3. `docs/adr/0019-antagonist-mandatory-by-default.md`: Q17 is cited in Context and Decision, as Q14 and Q16 are. I also added one matching bullet each to Consequences and Validation criteria; the latter says `ticket check` rejects an override without the optional setting. The status is still `PROPOSED`.
4. `docs/workflow/enforcement-matrix.md`, RF-19: the planned gate also accepts a recorded override.
5. `docs/tickets/CLAUDE-KIT-001/REQUIREMENTS.md`, Phase 7 note: same, and Q17 added to the citations.

No record format was invented.

## Verification

`grep -rniI "skip" docs/workflow docs/adr docs/tickets/CLAUDE-KIT-001/REQUIREMENTS.md`, run after the edits (file and line, text shortened):

```
docs/workflow/enforcement-matrix.md:44    RF-19 (updated)
docs/tickets/CLAUDE-KIT-001/REQUIREMENTS.md:91    Phase 7 note (updated)
docs/workflow/spec.md:113                 RF-11 "if an optional Antagonist was skipped ... (§5.4)"
docs/workflow/spec.md:161                 principle 2 "... human gate remains, §5.4"
docs/workflow/spec.md:163                 principle 4 "... human gate remains, §5.4"
docs/workflow/spec.md:219                 §5.2 AUDIT.md row "each skip ... (§5.4)"
docs/workflow/spec.md:267                 ADR state diagram "if skipped, human (§5.4)"
docs/workflow/spec.md:276                 §5.4 (updated)
docs/workflow/spec.md:327                 ticket-analyze "(skipped Antagonist: §5.4)"
docs/workflow/spec.md:429                 Phase 2 gate "(skipped Antagonist: §5.4)"
docs/workflow/spec.md:497                 loop diagram note "(§5.4)"
docs/workflow/spec.md:685                 L13 (updated)
docs/adr/0019-antagonist-mandatory-by-default.md:23,37,51,52,67,76
docs/adr/0012-audit-and-delegation-records.md:42   "records each skip of an optional Antagonist (spec §5.2; Phase 7)"
docs/adr/0012-audit-and-delegation-records.md:55   "each skip of an optional Antagonist with its reason"
docs/workflow/visuals/02-pipeline.svg:16           "if skipped, the human gate alone applies"
docs/adr/README.md:54                              "with a skipped Antagonist, by the human (spec §5.4)"
```

`git diff --stat`:

```
 docs/tickets/CLAUDE-KIT-001/REQUIREMENTS.md              |  6 +++---
 docs/adr/0019-antagonist-mandatory-by-default.md | 14 ++++++++++++++
 docs/workflow/enforcement-matrix.md              |  2 +-
 docs/workflow/spec.md                            |  4 ++--
 4 files changed, 20 insertions(+), 6 deletions(-)
```

The matrix still has 43 requirement rows, and `git diff --check` reported nothing.

## Notes

I found no place that contradicts the rule. These say less than it and were left unedited:

- **Point to §5.4:** `spec.md` lines 113, 161, 163, 219, 267, 327, 429 and 497, and `docs/adr/README.md:54`. Line 219 (the §5.2 list of what `AUDIT.md` holds) is the one most worth extending, since it does not mention the override record.
- **Do not point to §5.4 directly:**
  - `docs/adr/0012-audit-and-delegation-records.md` lines 42 and 55 list the `AUDIT.md` contents with skips only. Line 42 cites §5.2.
  - `docs/workflow/visuals/02-pipeline.svg:16` mentions the skip only.
  - Neither contradicts the rule, so the brief's constraint kept me from editing them. You may want a follow-up for both.
- **Not matched by "skip":** `enforcement-matrix.md` row RNF-09 says leaving draft depends on status and `AUDIT.md`, which remains true.
