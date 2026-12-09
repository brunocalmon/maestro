# FIND-INT-009 — No single ADR numbering rule yet

| Field | Value |
| --- | --- |
| ID | FIND-INT-009 |
| Status | fixed 2026-12-07: the comment in `src/extensions/router.ts` was corrected (delegation 029) |
| Target | `src/extensions/router.ts:2` |
| Evidence | Checked 2026-12-07. `docs/adr/` exists, with ADRs `0010` to `0020` and the numbering rule in `docs/adr/README.md`; `docs/tickets/CLAUDE-KIT-001/adr/000-index.md` only links to them. `src/extensions/router.ts:2` still cites an "ADR 001" for which no file is tracked. |
| Local mitigation | None. |
| Definitive fix | Done: one sequential `NNNN` series in `docs/adr/`; `0010` to `0018` keep their numbers. Remaining: correct the comment in `src/extensions/router.ts`. |
| New ticket? | No. Handled inside CLAUDE-KIT-001 (Phase 4). |
| Before/after merge | In Phase 4, which changes shipped files and bumps the version (Q15). |
