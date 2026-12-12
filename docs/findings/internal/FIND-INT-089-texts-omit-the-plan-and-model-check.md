# FIND-INT-089 — Skill and router texts omit the plan and model check of `ticket check`

| Field | Value |
| --- | --- |
| ID | FIND-INT-089 |
| Status | open, priority low; sources corrected by step 124 (2.1.116), the installed copies wait for `setup` |
| Target | `resources/skills/ticket-verify/SKILL.md`, its copy `.claude/skills/ticket-verify/SKILL.md`, `src/extensions/router.ts`, its copies in `AGENTS.md` and `.maestro/extensions.json`; `src/ticket/command.ts` (`USAGE_TICKET_CHECK`) |
| Evidence | 2026-12-12, review 120 (F7), checked in step 122 by search. The first five say the tool checks "structure, git and drift" (the router and its copies add "against `LOGBOOK.md`") and omit `D1`. The `--help` text names `D1` but not the steps `S1`, `L2`, `L3`, `K1` to `K3` and `O1`. |
| Local mitigation | `docs/workflow/ticket-commands.md` describes the steps. |
| Definitive fix | Correct the sources in `resources/` and `src/`, raise the version and run `setup` so the copies follow. |
| New ticket? | No: ticket 2. |
| Before/after merge | After. |

## Step 124 (2026-12-12)

Corrected: `resources/skills/ticket-verify/SKILL.md`, `src/extensions/router.ts`
and `USAGE_TICKET_CHECK` in `src/ticket/command.ts`. Not corrected, because
`setup` writes them and step 124 did not run it here:
`.claude/skills/ticket-verify/SKILL.md`, `AGENTS.md` and
`.maestro/extensions.json`.
