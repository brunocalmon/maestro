---
ticket: CLAUDE-KIT-001
mode: full
status: IMPLEMENTING
updated: 2026-12-07
---

# References

| Source | Location | Note |
| --- | --- | --- |
| Workflow spec | [`docs/workflow/spec.md`](../../workflow/spec.md) | Source of truth for the target design, in English |
| Enforcement matrix | [`docs/workflow/enforcement-matrix.md`](../../workflow/enforcement-matrix.md) | What is enforced today and what is planned |
| Architecture decision records | [`docs/adr/`](../../adr/README.md) | One `NNNN` series |
| Workflow spec (original input) | `/home/bcalmon/distrobox/dev-env/Documents/fluff/agentic-workflow-spec/README.md` | External, in Portuguese, not changed; the repository copy replaces it |
| Gap analysis (input, docs only) | `/home/bcalmon/distrobox/dev-env/Documents/fluff/agentic-workflow-spec/maestro-gap-analysis.md` | Must be re-verified against code (rule 10). Not copied into the repository (`QUESTIONS.md`, Q13) |
| Task prompt (input) | The prompt the human gave to start CLAUDE-KIT-001. Not copied into the repository | Source of the Phase 0 items, the acceptance criteria and the ADR decisions. Rules cited as "rule N" (for example rules 2, 4, 10, 14) come from it. Whether to copy it into this Wiki is a human decision |
| Repository instructions | `AGENTS.md`, `CLAUDE.md` (root) | Maestro router and skill rules |
| Project language | `.maestro/config.yaml` | `language.default: en_US` |
| Baseline output | `baseline-verify.txt` (this wiki) | `npm run verify` run in Phase 0 |
| Existing findings | `docs/findings/internal/`, `docs/findings/external/`, `docs/findings/archived/` | Format reference |
