# FIND-INT-087 — A hoisted `skills` package would be reported missing

| Field | Value |
| --- | --- |
| ID | FIND-INT-087 |
| Status | open, priority low; not reproduced |
| Target | `src/skills/executor.ts` (`resolveSkillsBin`) |
| Evidence | 2026-12-12, from reading the code (step 118): only the `node_modules` of the package itself is searched. If maestro is installed as a dependency and npm hoists `skills`, both `setup` and `doctor` would not find it. |
| Local mitigation | The documented install is a clone, where the package is local. |
| Definitive fix | Resolve the package through Node's module resolution. |
| New ticket? | No: ticket 2. |
| Before/after merge | After. |
