# FIND-INT-027 — `setup` rewrites the bundled skill on every run

| Field | Value |
| --- | --- |
| ID | FIND-INT-027 |
| Status | open, priority low, not blocking |
| Target | `src/skills/deliver.ts` (`deliverBundledSkill`), `src/setup/run.ts` (`BUNDLED_SKILLS`) |
| Evidence | The write is unconditional (`writeFileSync`), so a person's edit to `maestro-extension-creator` is lost on the next `setup`. The five workflow skills of delegation 032 do not use this path. Reported by executor 032; maestro read the code. |
| Local mitigation | None. |
| Definitive fix | The human decides whether this skill is package-owned (document it) or follows the additive policy. |
| New ticket? | No; the human decides when. |
| Before/after merge | Not blocking. |
