# FIND-INT-039 — A read-only config with missing keys makes `setup` throw

| Field | Value |
| --- | --- |
| ID | FIND-INT-039 |
| Status | open, priority low, not blocking |
| Target | `src/config/write.ts` |
| Evidence | 2026-12-08, executor 051: a readable `config.yaml` with mode 0444 and missing keys makes the backfill throw `EACCES`. |
| Local mitigation | Make the file writable. |
| Definitive fix | Report it and go on, as for an unreadable file. |
| New ticket? | No. |
| Before/after merge | Not blocking. |
