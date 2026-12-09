# 061 — executor blocked: `guard-destructive` on a second line (FIND-INT-050)

Recorded by the maestro from the executor's report.

- The installed `guard-secrets` refused the shell call that would have applied the fix (a here-document with a patch script). The executor stopped, as its briefing requires.
- Cause, inferred by the executor and not re-run: a false positive. The patch text held an awk pattern with `env` in an alternation, and the environment-dump check reads the whole command, here-document bodies included.
- Changed: only the new `tests/hooks-destructive-multiline.test.ts`, uncommitted. The fix is not applied; no version bump; `npm run verify` not run.
- Waits for the human's decision on how to apply the fix.
