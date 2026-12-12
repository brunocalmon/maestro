# FIND-INT-074 — Nothing guides the user, or the maestro, to the right skill for the request and the stage

| Field | Value |
| --- | --- |
| ID | FIND-INT-074 |
| Status | open, priority medium; planned fix in ticket 2 |
| Target | `resources/agents/maestro/behavior.md`, `src/setup/run.ts` report, the skills catalog (missing) |
| Evidence | 2026-12-12: `skills-lock.json` lists about 40 installed skills. The only guidance is `ask-matt` (a user-invoked router, `disable-model-invocation`), the Wayfinder `Next action … naming the skill` inside the ticket flow, and a `behavior.md` that names only `ticket-*` and `delegate`. `maestro setup` prints no initial path. No code recommends a skill from the project stage. |
| Local mitigation | The user asks `ask-matt`. |
| Definitive fix | RFC: a declared catalog in `config.yaml` (stages, when to use, next skills) with layered defaults, `maestro skills next`, and the initial path in the `setup` report. |
| New ticket? | Yes, ticket 2. |
| Before/after merge | After. |
