# FIND-INT-020 — Shipped agent behavior still offers an external CLI route and ad-hoc agents

| Field | Value |
| --- | --- |
| ID | FIND-INT-020 |
| Status | fixed 2026-12-07; archived |
| Target | `resources/agents/maestro/behavior.md` |
| Evidence | Checked 2026-12-07: lines 11 and 33 offer an ad-hoc agent; lines 15 and 16 offer a subprocess of an external CLI. Spec decisions D10 and D11 (Claude only, three agents) rule both out. |
| Local mitigation | None. |
| Definitive fix | Rewrite the text when the kit content is built. A change under `resources/` needs a version bump. |
| New ticket? | No. Phase 4 item. |
| Before/after merge | Phase 4. |

Fixed in delegation 033 for new projects. A project that already has `.maestro/subagents/maestro/*.md` keeps the old text, because those files are written only when absent.
