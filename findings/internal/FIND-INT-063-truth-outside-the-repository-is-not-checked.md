# FIND-INT-063 — Nothing checks what lives outside the repository

| Field | Value |
| --- | --- |
| ID | FIND-INT-063 |
| Status | open |
| Target | the `delegate` skill briefing template (`resources/skills/`), the workflow rules, a possible guard or `ticket check` rule |
| Evidence | 2026-12-09, reported by the human. In Phase 6 the maestro wrote a draft of a future issue and several probes to the session scratchpad, and the briefings told executors and the antagonist to use `mktemp -d` for logs and clones. The leftovers could not be removed by the agent (`guard-destructive` refuses a recursive delete), and the draft would have been lost on a reboot. |
| Local mitigation | Working agreement 15 in `docs/CLAUDE-KIT-001/METHODOLOGY.md`: truth stays in the repository, `/tmp` is for what may be lost. The draft was moved into the ticket folder. |
| Definitive fix | Not decided. Candidates, to weigh in the design: a line in the briefing template; a `ticket check` or `doctor` rule that flags a record that points to a path outside the repository; a guard that refuses a write of a document file outside it. Each has false positives (logs and clones are legitimate in `/tmp`). |
| New ticket? | Yes, next phase, together with FIND-INT-062 (structure of `docs/`). |
| Before/after merge | After: changing the shipped templates now would change what was reviewed. |
