# FIND-INT-042 — A `settings.json` holding `null` makes `setup` throw

| Field | Value |
| --- | --- |
| ID | FIND-INT-042 |
| Status | open, priority low |
| Target | `src/setup/write.ts` (`writeSettings`) |
| Evidence | 2026-12-08: `writeSettings` on a temporary project whose `.claude/settings.json` is `null` throws `Cannot read properties of null (reading 'hooks')`. The same code is there before delegation 053. |
| Local mitigation | None. |
| Definitive fix | Treat a settings value that is not an object like invalid JSON. |
| New ticket? | No. |
| Before/after merge | Not blocking. |
