# FIND-INT-078 — maestro state is versioned against its own config, and the code graph is empty

| Field | Value |
| --- | --- |
| ID | FIND-INT-078 |
| Status | open, priority low |
| Target | `src/setup/`, `.maestro/config.yaml` (`git.common_rules_state`), `.maestro/quarantine/`, `code-review-graph` hook |
| Evidence | 2026-12-12, phase 8c conference of the previous session. (1) `.maestro/config.yaml` declares `.maestro/install.json`, `.maestro/extensions.json` and `.maestro/quarantine/` as `ignored: true`, yet commit `8395d59` tracks `.maestro/quarantine/agent-maestro-7956acbe313d.md` and changed `install.json`; `git check-ignore` does not match them. (2) `setup` wrote `.maestro/approved-commands.json` without a final newline. (3) `maestro doctor` reports the `code-review-graph` with `Nodes: 0`, `Files: 0`, although it was built at commit `234c2e1`. (4) `.dev-bootstrap-built-sha` was added to the shared `.git/info/exclude` of the main repository, so it applies to every worktree, while the LOGBOOK says "local". |
| Local mitigation | None. The files stay as committed. |
| Definitive fix | `setup` writes the ignore rules that `config.yaml` declares, or the config stops declaring `ignored: true` for tracked files; `setup` keeps the final newline; the graph hook reports an empty graph as a failure. |
| New ticket? | Yes, ticket 2. |
| Before/after merge | After. |
