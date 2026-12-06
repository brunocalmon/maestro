# FIND-INT-010 — `.maestro/install.json` records 2.1.34 while `package.json` is 2.1.36

| Field | Value |
| --- | --- |
| ID | FIND-INT-010 |
| Status | open (observed in Phase 0 item 3; not fixed) |
| Target | `.maestro/install.json`, `package.json` |
| Evidence | `package.json:3` → `"version": "2.1.36"`. `.maestro/install.json:3`, `:9` and the following entries → `"version": "2.1.34"` (checked by `rg -n '"version"'`). `.version-checksum.json` is at 2.1.36. |
| Local mitigation | None. Not fixed. |
| Definitive fix | Not decided. The install record is written by `maestro setup`, which must not run in the real repository without approval (task prompt, rule 4). The drift needs to be understood before any change. |
| New ticket? | No. Handled inside CLAUDE-KIT-001 (Phase 4, projection). |
| Before/after merge | Before the projection of the kit (Phase 4.4), because the checksums record the version. |
