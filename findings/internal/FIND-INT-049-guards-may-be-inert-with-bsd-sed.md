# FIND-INT-049 — The shell guards may be inert with the macOS `sed`

| Field | Value |
| --- | --- |
| ID | FIND-INT-049 |
| Status | open |
| Target | `src/hooks/claude-code.ts` (`_hook_str`) |
| Evidence | 2026-12-08, delegation 057, from reading the code: `\\|` in a basic regular expression is a GNU extension. Not run on macOS. |
| Local mitigation | None. |
| Definitive fix | Extract the fields without the extension, and test with a POSIX `sed`. |
| New ticket? | No. |
| Before/after merge | Waits for the human's decision. |
