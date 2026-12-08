# Result 055 — executor (second run)

## Report

- FIND-INT-024: `guard-secrets` keeps its two patterns and adds a quote-aware pass: printers with arguments (`head`, `tail`, `grep`, `sed`, `base64` and others), `printenv` of a secret name, `export -p`, `echo` of a secret variable.
- FIND-INT-038: a ticket pattern matching an empty or blank text, a branch prefix git refuses and a `.git` folder segment are now refused.
- New version 2.1.69.
- What still gets through: other printers (`awk`, `cut`, `rg`, `printf`, `declare -p`, `set`, interpreters, `git show`); `bash -c`, `eval`, `ssh`, `docker exec`, `xargs`, `timeout`; command substitution in backticks or double quotes, heredocs and here-strings; arguments after an unquoted `$(...)`; globs, file names held in variables, recursive search; `DATABASE_URL` or a lowercase name; bare `env`/`printenv` before `;` or a newline; copy then print.
- New false positives: `grep`, `sed` or `head` on `.env.example` or `src/credentials.ts` are denied (as `cat` already was); `MAX_TOKENS` counts as secret; `echo "$TOKEN" | cmd` is denied even into `--password-stdin`.
- Also accepted still: `ticket.pattern: \S+`, `test_lint.forbidden_patterns: ['']`.
- The installed guard refused one of its edit scripts (a heredoc quoting test cases); it used the file edit tool instead.
- Out of scope: the hook adapter cuts a `commands[]` list at the first `]`.

## Maestro review

- Diff of `resources/hooks/guard-secrets.md` and `src/config/workflow.ts` read.
- `npm run verify`: exit 0, 165 files, 982 tests.
- Probe of the translated hook: denials and allowances as expected, except a batch whose first command holds `]`, which is allowed (FIND-INT-043).
- Code graph: 36 changed functions, 0 affected flows, risk 0.40 (cumulative since the graph build).
