# FIND-INT-076 — No ticket close with consolidation, no reconcile for a first install, and no owner or alias

| Field | Value |
| --- | --- |
| ID | FIND-INT-076 |
| Status | open, priority high; planned fix in ticket 2, first manual run before ticket 1 closes |
| Target | `src/ticket/`, `src/task/close.ts`, `src/docs/`, `src/setup/` |
| Evidence | 2026-12-12, requirements of the human: `maestro task close` handles git and the worktree only; nothing consolidates a finished ticket into the project documentation (what enters, leaves, changes, what is still to come); nothing builds a current documentation snapshot for a project installed with poor or no documentation; no alias identifies who works or who authored a record, and a ticket folder carries no owner. Today ADRs and findings cite evidence inside `tickets/`, so deleting a ticket would break them. |
| Local mitigation | The first consolidation (ticket 1) is done by process: a disposition table, the update of the state documents, the antagonist. |
| Definitive fix | RFC "Identity" and "Ticket close and reconcile": `user.alias` in local state, `author` and `participants` in metadata, the id `<alias>-<id>`, `maestro ticket transfer`, `maestro ticket close` with the state `CONSOLIDATED`, `maestro docs reconcile` with two triggers, `workflow.ticket.on_close` (`keep` by default). |
| New ticket? | Yes, ticket 2. |
| Before/after merge | The manual consolidation before ticket 1 closes; the tool after. |
