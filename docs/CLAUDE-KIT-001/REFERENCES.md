---
ticket: CLAUDE-KIT-001
mode: full
status: IMPLEMENTING
updated: 2026-12-06
---

# References

| Source | Location | Note |
| --- | --- | --- |
| Workflow spec (input) | `/home/bcalmon/distrobox/dev-env/Documents/fluff/agentic-workflow-spec/README.md` | Source of truth; to be copied to `docs/workflow/spec.md` in Phase 3 |
| Gap analysis (input, docs only) | `/home/bcalmon/distrobox/dev-env/Documents/fluff/agentic-workflow-spec/maestro-gap-analysis.md` | Must be re-verified against code (rule 10) |
| Task prompt (input) | The prompt the human gave to start CLAUDE-KIT-001. Not copied into the repository | Source of the Phase 0 items, the acceptance criteria and the ADR decisions. Rules cited as "rule N" (for example rules 2, 4, 10, 14) come from it. Whether to copy it into this Wiki is a human decision |
| Repository instructions | `AGENTS.md`, `CLAUDE.md` (root) | Maestro router and skill rules |
| Project language | `.maestro/config.yaml` | `language.default: en_US` |
| Baseline output | `baseline-verify.txt` (this wiki) | `npm run verify` run in Phase 0 |
| Existing findings | `findings/internal/`, `findings/external/`, `findings/archived/` | Format reference |
