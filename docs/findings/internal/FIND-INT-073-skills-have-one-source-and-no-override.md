# FIND-INT-073 — Skills: one source, no override, and a name clash aborts the whole set

| Field | Value |
| --- | --- |
| ID | FIND-INT-073 |
| Status | open, priority medium; planned fix in ticket 2 |
| Target | `src/skills/source.ts`, `src/skills/install.ts`, `src/skills/project.ts` |
| Evidence | 2026-12-12, read from the code (not run): `OFFICIAL_SOURCES` accepts only `mattpocock/skills`; `installSkills` returns `name conflict with content already present … Nothing was written` when a not-recorded directory has the name of a source skill, so one user skill blocks the whole set; projection keeps a diverged copy but there is no explicit override and no proxy (`extends`). |
| Local mitigation | A user can drop a skill with a different name in `.agents/skills/`. |
| Definitive fix | RFC "Skills": `skills.sources` list, `.maestro/skills/` never touched, the project folder wins on a name clash and is listed, `extends:` skills. |
| New ticket? | Yes, ticket 2. |
| Before/after merge | After. |
