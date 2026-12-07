# FIND-INT-031 — `setup` and `doctor` still carry migrations of older installs

| Field | Value |
| --- | --- |
| ID | FIND-INT-031 |
| Status | open; the human decides (Q24 rejects old compatibility) |
| Target | `src/hooks/identity.ts` (`isLegacyEntry`), `src/setup/write.ts`, `src/setup/layout.ts`, `src/extensions/migrate.ts`, `src/setup/record.ts` |
| Evidence | Found by search, 2026-12-07: inline legacy hook entries are replaced and reported by `doctor`; extension blocks are moved between instruction files; record fields are optional "in older records". |
| Local mitigation | None needed. |
| Definitive fix | Delete the migrations, if the human extends Q24 to them. |
| New ticket? | No. |
| Before/after merge | Not blocking. |
