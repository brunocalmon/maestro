# FIND-INT-085 — `ticket init --adopt` does not create the `LOGBOOK.md` that `ticket check` requires

| Field | Value |
| --- | --- |
| ID | FIND-INT-085 |
| Status | open, priority low |
| Target | `src/ticket/adopt.ts` |
| Evidence | 2026-12-12: an old ticket folder adopted in a temporary project holds `INDEX.md`, `NEXT-SESSION.md` and `PROGRESS.yaml` only; the check passed after the template was copied by hand. The failure without the copy was reported by the step 117 executor. |
| Local mitigation | The operating guide has the `cp` from `_template`. |
| Definitive fix | `--adopt` adds `LOGBOOK.md` when it is missing. |
| New ticket? | No: ticket 2 is enough. |
| Before/after merge | After. |
