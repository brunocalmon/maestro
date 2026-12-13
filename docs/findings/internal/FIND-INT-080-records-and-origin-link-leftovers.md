# FIND-INT-080 — leftovers of the records and origin rules

| Field | Value |
| --- | --- |
| ID | FIND-INT-080 |
| Status | open, priority low |
| Target | `src/ticket/records.ts`, `src/ticket/check.ts`, `docs/workflow/spec.md` |
| Evidence | 2026-12-12, executor 116, read and not run by the orchestrator. (1) A `Records:` line appended after an undated `##` section does not belong to the last dated entry, so appending at the end of the file does not clear the warning; a new dated entry does. (2) K3 does not recognise `/docs/prds/…` or `docs/prds/…` in the ticket `INDEX.md`. (3) K2 counts a URL containing `rfcs/<name>.md` as a citation, although K1 rejects URLs. (4) The `stop-logbook` row of `spec.md` does not mention `Records:`. |
| Local mitigation | Start a new dated entry; use relative links. |
| Definitive fix | One link resolver for K1, K2 and K3; the messages say "new dated entry" when the last entry is not at the end; the `spec.md` row. |
| New ticket? | Yes, ticket 2. |
| Before/after merge | After. |
