# FIND-INT-084 — A normal install needs two workarounds: `skills` on PATH for `doctor`, and `chmod +x`

| Field | Value |
| --- | --- |
| ID | FIND-INT-084 |
| Status | fixed by step 118 (2.1.113) |
| Target | `src/doctor/subsystems.ts`, `src/skills/executor.ts`, build output `dist/cli.js` |
| Evidence | 2026-12-12: in an empty project set up from this build, `maestro doctor` exits 1 with `skills not found on PATH` and exits 0 once `node_modules/.bin` is on PATH, while `setup` uses the bundled copy. Reported by the step 117 executor and not re-run by the maestro: `dist/cli.js` is built without the executable bit, and `doctor` passes the ANSI codes of `skills list` through. |
| Local mitigation | The operating guide has both steps (second link, `chmod +x`). |
| Definitive fix | `doctor` resolves `skills` as `setup` does; the build sets the executable bit. |
| New ticket? | No: decide in Phase 9. |
| Before/after merge | Before is preferred: it is the first thing a new user runs. |
