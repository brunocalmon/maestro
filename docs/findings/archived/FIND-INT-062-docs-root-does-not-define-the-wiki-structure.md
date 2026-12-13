# FIND-INT-062 — The `docs/` root does not define the wiki structure

| Field | Value |
| --- | --- |
| ID | FIND-INT-062 |
| Status | fixed, accepted by the human at the Phase 8 gate on 2026-12-12 (ADR 0028) |
| Target | the repository layout (`docs/`, `findings/`), `workflow.docs.root` / `workflow.docs.adr` in `src/config/workflow.ts`, the ticket path `<docs.root>/<ticket>/` read by the guards, `maestro setup` and its templates |
| Evidence | 2026-12-09, reported by the human while reviewing this repository. `findings/` sits at the repository root, outside `docs/`, although it is part of the wiki. The root of `docs/` holds loose folders: `CLAUDE-KIT-001/` (a ticket), `workflow/`, `agents/`, `adr/`. There is no folder for tickets, PRDs, RFCs, brainstorms, discussions or issues. The default `docs.root` is `docs` and the guards (`guard-delegation-plan`, `stop-logbook`, `guard-pr-draft`, `ticket check`) read a ticket at `<docs.root>/<ticket>/`, so the layout follows the contract. Not checked: the layout that `maestro setup` creates in another project. |
| Local mitigation | None; the content of the ticket folder and of `docs/workflow/` is as wanted, only the structure is. |
| Definitive fix | Design decided on 2026-12-09 (Q63 to Q67): ADR 0028 (PROPOSED). The tool produces and keeps the structure (`maestro docs init`, `maestro docs migrate`, a guard, a `ticket check` step); tickets in `<docs.root>/tickets/<ticket>/`, `findings/` under `docs/findings/`, a fixed set of ten kinds. Implementation follows in Phase 8. Never fixed by moving files by hand. |
| New ticket? | No: handled in Phase 8 of this ticket (design discussion done, ADR 0028). |
| Before/after merge | After the merge of Phase 6: changing it now would change the contract that was tested and reviewed. |
