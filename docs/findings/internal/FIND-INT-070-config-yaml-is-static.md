# FIND-INT-070 — `.maestro/config.yaml` is created once and never maintained or read

| Field | Value |
| --- | --- |
| ID | FIND-INT-070 |
| Status | open, priority high. CLAUDE-KIT-002 fixes the four detected `project` values (`maestro config sync`), the drift report (`maestro context`) and the session-start hook of the maestro (ADRs 0035 to 0037). Open: the `system` block, `maestro config show` and `maestro doctor` failing on drift. |
| Target | `src/config/schema.ts` (defaults), `src/setup/`, `src/doctor/`, the hooks |
| Evidence | 2026-12-12: the `project` and `system` blocks keep the values of creation (only `system.os` is filled; distro, cpu, gpu, ram empty) days into the work; no code outside `schema.ts` reads them; no hook reads the config except the `workflow.*` settings; The git history of the file shows only feature commits. Correction (2026-12-13): an earlier version of this row said this repository's file has no `agents` or `workflow` block; it has both. |
| Local mitigation | None. |
| Definitive fix | RFC "Config that lives": `maestro config sync`, `config show`, `maestro context` and a read-only session-start hook; `system` in ignored local state; `doctor` fails on drift. |
| New ticket? | Yes, ticket 2. |
| Before/after merge | After. |
