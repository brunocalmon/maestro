# FIND-INT-045 — The workflow hooks start node even with the workflow off

| Field | Value |
| --- | --- |
| ID | FIND-INT-045 |
| Status | open |
| Target | `resources/hooks/guard-ticket-branch.md`, `guard-approval-gate.md` |
| Evidence | 2026-12-08, maestro probe: about 130 ms per call per hook on every edit and shell call with `workflow.enabled: false`. |
| Local mitigation | None. |
| Definitive fix | Skip the call in the script when the config cannot be enabling the workflow, without a second config parser. |
| New ticket? | No. |
| Before/after merge | Not blocking. |
