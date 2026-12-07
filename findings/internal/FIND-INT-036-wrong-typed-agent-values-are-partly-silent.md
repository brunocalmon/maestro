# FIND-INT-036 — Some wrong-typed agent values are ignored without a warning

| Field | Value |
| --- | --- |
| ID | FIND-INT-036 |
| Status | open, priority low, not blocking |
| Target | `src/agents/project.ts`, `src/agents/read.ts` |
| Evidence | 2026-12-08, executor 049: with a non-text maestro `behavior` or `additional_behavior`, `setup` projects the maestro without the value and prints no warning (`doctor` reports it). A `capability.skills` value that is not a list is ignored, for the maestro and the subagents. |
| Local mitigation | None. |
| Definitive fix | `setup` and `doctor` report every wrong-typed value the same way. |
| New ticket? | No. |
| Before/after merge | Not blocking. |
