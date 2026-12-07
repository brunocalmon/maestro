# FIND-INT-011 — Question: why `doctor` exits non-zero for an ABSENT subsystem

| Field | Value |
| --- | --- |
| ID | FIND-INT-011 |
| Status | open, as a question (observed in Phase 0 item 3; the code states an intent; not a defect yet) |
| Target | `src/doctor.ts:150–154` |
| Evidence | `src/doctor.ts:150–152` says absence or failure of a subsystem "enters the exit code (`SPEC-0025`, `FR-005`), same as an npm/python dependency that isn't present". `src/doctor.ts:153–154` says only `FAIL` moves the exit code for the maestro's own guarantees; `WARN` does not. So the exit code is deliberate, and the observation depends on whether ABSENT is a defect or a state. |
| Local mitigation | None. |
| Definitive fix | Decision needed from the human: does ABSENT count as a failure for the subsystems (current code, per `SPEC-0025`), or as a warning? The answer is not in the repository; the spec is outside it. |
| New ticket? | No. The question is answered in CLAUDE-KIT-001 when the human decides. |
| Before/after merge | Before Phase 1 changes `doctor` (category I). |
