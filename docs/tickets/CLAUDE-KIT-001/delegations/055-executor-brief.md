## Role

Executor. You do exactly the task below. You have no earlier context. Work only in `/home/bcalmon/Projects/maestro-wt-phase6`.

## Task

1. `resources/hooks/guard-secrets.md` lets common commands print a secret. Close these: `head -n 5 .env`, `grep . .env`, `sed -n p .env`, `base64 id_rsa`, `printenv API_KEY`, `export -p`, `echo $API_KEY`.
2. `src/config/workflow.ts` accepts values it should refuse: `ticket.pattern: ''` (matches anything), `ticket.branch_prefix: a//.b.lock/` (no valid git branch can start so), `docs.root: .git/hooks` (and `docs.adr` likewise).

## Acceptance criteria

1. The commands of item 1 are denied, also after `;`, `&&`, `||` or `|`, and with the credential files the hook already knows. For `printenv` and `echo`, deny variables whose name looks like a secret (key, token, secret, password and the like).
2. Ordinary work stays allowed, each with a test: `printenv HOME`, `echo $PATH`, `export FOO=bar`, `grep -r "\.env" src`, `grep -n token src/auth.ts`, `sed -i 's/a/b/' .env`, `head -n 5 README.md`, a commit message that mentions `cat .env`, and `ls -la .env`. Everything denied today stays denied.
3. The values of item 2, and other values of the same kinds, are refused through the existing reporting, and the defaults apply. Today's valid values stay valid.
4. Tests run the translated hook script on real JSON events; no mocks. Each fix has a test you saw fail first.
5. The `guard-secrets` text in `docs/workflow/enforcement-matrix.md` (two places) says exactly what is blocked and what still gets through.
6. New patch version; `npm run verify` exits 0.

## Context

`src/hooks/claude-code.ts` wraps the script of a hook and supplies `HOOK_COMMAND`. A batch tool joins its commands with `;`. `scripts/check-version-checksum.mjs` requires `npm version patch --no-git-tag-version` after a change under `src/` or `resources/`. The repository language is English (`en_US`).

## Constraints

Only this scope. Do not add, remove or rename config keys. Do not edit anything under `docs/tickets/CLAUDE-KIT-001/`, `docs/findings/` or `.maestro/`. Do not run `maestro setup` or `maestro doctor` on this repository or on the real `HOME`. No global installs. Do not commit or push. Report out-of-scope problems; do not fix them. If a hook or a permission blocks an action, do not work around it: report it. The installed guard of this repository may refuse test commands that name credential files: write those cases into test files instead.

## Verification

`npm run verify` (redirect to a file, read the end).

## Expected output

At most 20 lines: files changed, each criterion pass or fail, what still gets through, test counts, choices the briefing did not settle, out-of-scope problems.
