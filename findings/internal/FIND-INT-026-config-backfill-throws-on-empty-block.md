# FIND-INT-026 — The config backfill throws on an empty or scalar block

| Field | Value |
| --- | --- |
| ID | FIND-INT-026 |
| Status | open, priority low, not blocking |
| Target | `src/config/write.ts` (`backfillConfigFile`) |
| Evidence | Reported by executor 031: a block written as `agents:` with no value, or `executor: false`, makes `setup` throw; the same applies to other sections such as `git:`. Not reproduced by maestro. |
| Local mitigation | None. |
| Definitive fix | The backfill reports the invalid block and continues. |
| New ticket? | No; the human decides when. |
| Before/after merge | Not blocking. |
