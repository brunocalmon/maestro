# FIND-INT-016 — Phase-transition mechanics are not shipped by `setup`

| Field | Value |
| --- | --- |
| ID | FIND-INT-016 |
| Status | fixed 2026-12-07; archived |
| Target | `setup`-delivered rules block (`@brunocalmon/maestro`) |
| Evidence | Checked 2026-12-07 on `7e6fe1f`. The rule exists as `docs/tickets/CLAUDE-KIT-001/METHODOLOGY.md`, rule 13, which is specific to this ticket. Raised by the human outside the session. |
| Local mitigation | Rule 13 applies inside CLAUDE-KIT-001. |
| Definitive fix | Phase 4: the rules block delivered by `setup` carries the phase-transition mechanics as a standing rule of the registered `maestro` agent. |
| New ticket? | No. Handled inside CLAUDE-KIT-001 (Phase 4). |
| Before/after merge | Not blocking for Phase 3. |

Fixed in delegation 033: the `workflow` instruction block states the phase-transition mechanics.
