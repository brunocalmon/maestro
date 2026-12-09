## Summary

All four corrections are made in the working tree. Nothing was added, committed, stashed or pushed.

Files:
- `/home/bcalmon/Projects/maestro-wt-phase3/docs/workflow/enforcement-matrix.md`
- `/home/bcalmon/Projects/maestro-wt-phase3/docs/workflow/spec.md`

1. **Planned column:**
   - The legend now says "strongest mechanism a phase delivers for all or part of the requirement (`hook`, then `check`, then `skill`)".
   - RNF-06 is now `hook` (phases 6, 7).
   - RNF-09 is now `hook` (6, 7) and names `guard-approval-gate` and `guard-pr-draft`.
   - RF-12 and RF-14 are now `check` (4, 7).
   - All four rows say "Partial" and what is not covered.
2. **`protect-authorship`:** the hooks table row now states what the command must contain, where the trailer is read from, which names match, what passes and what is wrongly blocked, and cites FIND-INT-021. No requirement row relies on this hook (its row says "None of the RF or RNF"), so no requirement row changed for this item.
3. **spec §10:** L4 now gives the reason, and "(action prompt)" is removed from L5.
4. **spec §10:** added L13 (no format for a recorded skip) and L14 (ADR number collisions), with no solution proposed. §5.4 is untouched.

## Verification

- Matrix requirement rows: 43. All 43 keep the same columns.
- `git diff --stat`:

```
 docs/workflow/enforcement-matrix.md | 12 ++++++------
 docs/workflow/spec.md               |  6 ++++--
 2 files changed, 10 insertions(+), 8 deletions(-)
```

- The `protect-authorship` limits were checked by running the script fragment, behind the preamble from `src/hooks/claude-code.ts`, on 14 sample commands. The test script is a script in a scratch directory outside the repository.
- The "editor" case in that row comes from reading the script (the message is not in the command text); it was not one of the samples.

## Notes

- **Tool names not spelled out:** the matrix says "`Claude`, `Anthropic` or one of the four other tool names in the script". Writing the four names would have broken the Phase 3 criterion "no mention of another IDE, external agent or local model".
- **False positives:** the hook also blocks some human trailers (a listed name later in the text before the next `"`, or a `noreply@` address). The row states this. The hook's own `self_check` asks that human trailers be left alone, so you may want to record this as a finding; I did not edit `FINDINGS.md`.
- **Source of the Phase 6 and 7 lists:** `docs/tickets/CLAUDE-KIT-001/REQUIREMENTS.md` does not name the hooks or list the Phase 7 checks, only acceptance criteria per phase. The mechanism descriptions in the four rows therefore come from what the matrix already said (including its RF-11 and RF-19 rows).
- **RNF-11, not changed:** it is labelled `skill` and does not cite `guard-approval-gate`, although that hook arguably covers part of "the human is the last gate". It was outside the four named rows.
