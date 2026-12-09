## Summary

Edited `/home/bcalmon/Projects/maestro-wt-phase3/docs/workflow/enforcement-matrix.md` and `/home/bcalmon/Projects/maestro-wt-phase3/docs/workflow/spec.md`. Nothing was staged or committed.

1. **`guard-secrets` (row RNF-03 and the hooks table):** both now list the exact commands, the flag handling, the file names and the `env`/`printenv` dumps that are blocked. They give your six examples plus `echo $VAR` as allowed, and cite FIND-INT-024. RNF-03 still says non-shell reads are not covered.
2. **`behavior.md`:** I found nothing that loads it into a session. `setup` copies it to `.maestro/subagents/maestro/`, `src/agents/read.ts` only checks that the configured path exists, and `readAgentConfig` is called only from tests.
   - RF-28, RNF-07 and RNF-15 changed from `guidance` to `none`, with the file still mentioned.
   - RNF-11 stays `guidance`, marked partial, on another source: `.claude/skills/grilling/SKILL.md`.
   - No other row cites the file.
3. **`guard-pr-draft` (RF-19):** the planned gate now accepts a skip of an optional antagonist recorded in `AUDIT.md` with its reason.
4. **Spec §4:** principles 2 and 4 now say the human gate remains if an optional Antagonist is skipped (§5.4). "When it runs" in §5.4 is untouched.

## Verification

Hook script run against sample commands:
```
deny : cat .env | cat -n .env | head .env | tail -5 .env | cat .env.example
       cat ~/.aws/credentials | cat secrets.yaml | cat x.p12 | cat "id_rsa.pub"
       env | printenv | env | grep KEY
allow: head -n 5 .env | grep . .env | sed -n p .env | base64 id_rsa
       printenv API_KEY | export -p | echo $API_KEY | printenv -0
       cat a .env | cat < .env | sudo cat .env | /bin/cat .env | FOO=1 cat .env
       set | env; pwd | env > out
```
Search for loaders of `behavior.md`:
```
src/config/schema.ts:206   behavior: suggested(`${AGENTS_DIR}/maestro/behavior.md`)
src/agents/read.ts:11      ["instruction", "behavior"]     (existence check only)
src/setup/run.ts:117       seedAgentDefaults(root)         (copy only)
.claude/agents/maestro.md, AGENTS.md, CLAUDE.md: no reference
readAgentConfig: defined in src/agents/read.ts, called only in tests/agents-read.test.ts
```
Matrix and diff:
```
rows 43, column counts {7}; hooks table columns {3}
 docs/workflow/enforcement-matrix.md | 14 +++++++-------
 docs/workflow/spec.md               |  4 ++--
 2 files changed, 9 insertions(+), 9 deletions(-)
```

## Notes

- **`REQUIREMENTS.md` unchanged:** it does not describe `guard-pr-draft`; Phase 6 only says "the four hooks". Its note on accepting a recorded skip is under Phase 7 and covers the `AUDIT.md` verification.
- **RNF-11 is a judgment call:** the grilling skill covers confirmation only within a grilling session. If that is not enough to count as guidance, the row should be `none`.
- **Same antagonist assumption elsewhere in the spec (not edited):**
  - The pillar table row "Refinement and grilling" (line 55) and decision D3 in §9 name the Antagonist with no qualifier.
  - The §7.3 diagram's loop and closing branches only show the `APPROVED` path. The note above the loop covers the skip.
  - The `ticket-tdd` and `ticket-verify` rows are covered only by the "mandatory by default" sentence introducing the §5.7 table.
  - The §2 narrative says "mandatory by default (§5.4)" but not what closes the gate after a skip.
- **Visuals:** from a text search only, `visuals/01-mini-world.svg` says "only APPROVED goes up" and I saw no skip qualifier in it. `visuals/02-pipeline.svg` has one.
- **Hook fired during my checks:** the live `guard-secrets` hook blocked one of my test commands because a sample string in it matched. I dropped the matching samples and ran only the others.
