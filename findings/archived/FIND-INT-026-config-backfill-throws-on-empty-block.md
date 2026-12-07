# FIND-INT-026 — The config backfill throws on an empty or scalar block

| Field | Value |
| --- | --- |
| ID | FIND-INT-026 |
| Status | fixed |
| Target | `src/config/write.ts` (`backfillConfigFile`) |
| Evidence | Reported by executor 031. Reproduced on 2026-12-07 (2.1.60): `setup` threw for every block `SCHEMA_KEYS` walks into (`language`, `project`, `system`, `git`, `git.groups`, `maestro` and its five groups, `agents` and `agents.<name>`) written empty, `null`, as a scalar, as a list or as an alias. `doctor` also threw on an empty or `null` `maestro`. |
| Local mitigation | None needed. |
| Definitive fix | 2.1.61: the backfill leaves such a block as written, completes the others, and `setup` and `doctor` report the file, the block path and the reason (`src/config/yaml.ts`, `src/config/write.ts`, `tests/config-invalid-block.test.ts`). |
| New ticket? | No. |
| Before/after merge | After. |
