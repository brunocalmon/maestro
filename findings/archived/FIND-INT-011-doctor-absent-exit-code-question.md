# FIND-INT-011 — Question: why `doctor` exits non-zero for an ABSENT subsystem

| Field | Value |
| --- | --- |
| ID | FIND-INT-011 |
| Status | fixed 2026-12-07: answered by the human; the current behaviour stays (an ABSENT subsystem fails `doctor`). No code change |
| Target | `src/doctor.ts:133–138`, `:155–158`; `src/doctor/subsystems.ts:60` |
| Evidence | Checked 2026-12-07 on `b5a33bb`. The comment at `src/doctor.ts:133–136` says of each sub-doctor: "absence or failure enters the exit code, same as an npm/python dependency that isn't present". `src/doctor.ts:138` requires every subsystem to be `OK`, and `:155–158` returns exit code 1 otherwise. `src/doctor/subsystems.ts:60` reports `ABSENT` when the binary is not found on PATH; the subsystems are `skills` and `code-review-graph` (`:45–46`). `src/doctor.ts:140–142` says that for the maestro's own guarantees only `FAIL` moves the exit code, not `WARN`. So the exit code is deliberate, and the observation depends on whether ABSENT is a defect or a state. The comment used to cite `SPEC-0025`; the tag was removed in `c707423` and the spec file in `0367690`. |
| Local mitigation | None. |
| Definitive fix | Decision needed from the human: does ABSENT count as a failure for the subsystems (current code), or as a warning? Decided 2026-12-07: it counts as a failure. |
| New ticket? | No. The question is answered in CLAUDE-KIT-001 when the human decides. |
| Before/after merge | The original gate (before Phase 1 changes `doctor`, category I) has passed: Phase 1 was merged (`b41ecae`) without this decision. No new gate is set. |
