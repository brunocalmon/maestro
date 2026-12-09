# FIND-INT-024 — `guard-secrets` allows common ways to print a secret

| Field | Value |
| --- | --- |
| ID | FIND-INT-024 |
| Status | fixed 2026-12-08 (055, 2.1.69); the remaining gaps are in the enforcement matrix |
| Target | `resources/hooks/guard-secrets.md` |
| Evidence | Checked 2026-12-07 by running the hook script over sample command strings: `cat .env` is denied; `head -n 5 .env`, `grep . .env`, `sed -n p .env`, `base64 id_rsa`, `printenv API_KEY` and `export -p` are allowed. |
| Local mitigation | The enforcement matrix states the coverage. |
| Definitive fix | Widen the patterns, with tests. A change under `resources/` needs a version bump. |
| New ticket? | No. Phase 6 (enforcement hooks), unless the human wants it earlier. |
| Before/after merge | Not tied to the Phase 3 merge. |
