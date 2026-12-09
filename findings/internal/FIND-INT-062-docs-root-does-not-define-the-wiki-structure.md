# FIND-INT-062 — The `docs/` root does not define the wiki structure

| Field | Value |
| --- | --- |
| ID | FIND-INT-062 |
| Status | open |
| Target | the repository layout (`docs/`, `findings/`), `workflow.docs.root` / `workflow.docs.adr` in `src/config/workflow.ts`, the ticket path `<docs.root>/<ticket>/` read by the guards, `maestro setup` and its templates |
| Evidence | 2026-12-09, reported by the human while reviewing this repository. `findings/` sits at the repository root, outside `docs/`, although it is part of the wiki. The root of `docs/` holds loose folders: `CLAUDE-KIT-001/` (a ticket), `workflow/`, `agents/`, `adr/`. There is no folder for tickets, PRDs, RFCs, brainstorms, discussions or issues. The default `docs.root` is `docs` and the guards (`guard-delegation-plan`, `stop-logbook`, `guard-pr-draft`, `ticket check`) read a ticket at `<docs.root>/<ticket>/`, so the layout follows the contract. Not checked: the layout that `maestro setup` creates in another project. |
| Local mitigation | None; the content of the ticket folder and of `docs/workflow/` is as wanted, only the structure is. |
| Definitive fix | Not decided. The human's requirement: the root of `docs/` defines the wiki structure, with one folder per kind of document (tickets, findings, ADRs, RFCs, PRDs, brainstorms, discussions, issues, and so on) and nothing loose at the root; this repository follows the same structure that `maestro setup` creates. The structure is produced and kept by the tool and its guards, deterministically. It is never fixed by moving files by hand. |
| New ticket? | Yes, next phase, after a design discussion (one question at a time), then an ADR. |
| Before/after merge | After the merge of Phase 6: changing it now would change the contract that was tested and reviewed. |
