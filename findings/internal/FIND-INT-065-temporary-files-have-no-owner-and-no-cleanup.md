# FIND-INT-065 — Temporary files created by the cycle have no owner and no deterministic cleanup

| Field | Value |
| --- | --- |
| ID | FIND-INT-065 |
| Status | fixed pending review (Phase 7, brief 087: `maestro task tmp new` and `maestro task tmp clean`, `maestro task close` F6; the guard is unchanged) |
| Target | the briefing templates (`resources/skills/delegate`), a session temporary root, a deterministic cleanup in the tool (`maestro task`), the `maestro task close` closing step |
| Evidence | 2026-12-09, reported by the human. The antagonist of round 1 (082) cloned the repository and ran probes in two `mktemp -d` directories (`/tmp/tmp.R5p0UrkWB0`, `/tmp/tmp.wMQEzVwM05`) and left them, as its brief demanded, because `guard-destructive` matches any `rm -rf` in command position (`resources/hooks/guard-destructive.md`, line 233, no exception for `/tmp`). The maestro then asked the human to remove them. When the human told the maestro to try, `rm -rf` of exactly those two paths was stopped by the hook with "Recursive force delete. Confirm the path is what you intend before continuing." and shown as a `PreToolUse:Bash hook error`: no confirmation prompt appeared and the command did not run. |
| Local mitigation | The human removes the directories by hand. |
| Definitive fix | (a) One temporary root per session inside the session scratchpad; briefings send every clone, log and probe there and nowhere else. (b) A deterministic cleanup in the tool that removes only what is inside that root, with `fs.rm` of Node (no shell `rm -rf`), resolving paths with `realpath`, refusing a symlink that leaves the root and never touching anything outside it; `maestro task close` and the end of a delegation call it. (c) A narrow exception in the guard is not chosen: it loosens a guard. Principles: ADR 0026 (b) clean as you go, (c) deterministic tools. Reuses FIND-INT-063. |
| New ticket? | No, Phase 7 of this ticket. |
| Before/after merge | Before, together with the rest of the life cycle. |
