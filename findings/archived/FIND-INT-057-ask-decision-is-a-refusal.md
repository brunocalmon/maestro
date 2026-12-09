# FIND-INT-057 — A hook's `ask` decision refuses instead of asking

| Field | Value |
| --- | --- |
| ID | FIND-INT-057 |
| Status | fixed 2026-12-09 (068, 2.1.79) |
| Target | `src/hooks/claude-code.ts`, `POSTAMBLE` |
| Evidence | 2026-12-08, read by the maestro: a hook that sets `decision=ask` exits 2, the same as `deny`, so the person is never prompted. `guard-destructive` messages that say "Confirm" are plain refusals. |
| Local mitigation | The person runs the command in their own terminal. |
| Definitive fix | Emit a real permission prompt for `ask`, or word those messages as refusals. |
| New ticket? | No. |
| Before/after merge | Before the Phase 6 merge (Q46). |
