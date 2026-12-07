# FIND-INT-009 — The ADR range in the docs stops at SPEC-0019; the code cites up to SPEC-0025

| Field | Value |
| --- | --- |
| ID | FIND-INT-009 |
| Status | open (observed in Phase 0 item 3; not fixed) |
| Target | `README.md:24`, `docs/README.md:52`, `src/setup/readme.ts:28` (docs side); `src/setup/readme.ts:101,118` (code side) |
| Evidence | `README.md:24` and `docs/README.md:52` say the decisions are `SPEC-0001` through `SPEC-0019`. `src/setup/readme.ts:28` has the same range. Code comments cite `SPEC-0025` (`src/setup/readme.ts:101`, `:118`; `src/doctor.ts:150`, `:153`). |
| Local mitigation | None. Not fixed. |
| Definitive fix | Not decided. Phase 3 creates `docs/adr/` and needs a single numbering rule. The ADR files of this ticket use `NNNN` by decision id (`adr/000-index.md`), which is a different numbering. |
| New ticket? | No. Handled inside CLAUDE-KIT-001 (Phase 3). |
| Before/after merge | Before Phase 3 copies the index to `docs/adr/README.md`: the collision between the two numbering schemes must be decided. |
