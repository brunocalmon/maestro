# FIND-INT-033 — `setup` and `doctor` throw on a malformed config file

| Field | Value |
| --- | --- |
| ID | FIND-INT-033 |
| Status | fixed |
| Target | `src/config/write.ts` (`backfillConfigFile`), `src/agents/read.ts` |
| Evidence | Reported by executor 043 on 2026-12-07 (2.1.61); not reproduced by the maestro. `setup` throws when the whole file is a scalar or a list, or has a YAML syntax error and keys to add. `doctor` throws on an empty `config.yaml`. Executor 045 adds, from reading only: an alias to a missing anchor would likely make both throw. |
| Local mitigation | None needed. |
| Definitive fix | 2.1.65: `setup` and `doctor` report the file and the reason and write nothing to it (`src/config/yaml.ts` `loadConfig`, `tests/config-hardening.test.ts`). |
| New ticket? | No. |
| Before/after merge | Not blocking. |
