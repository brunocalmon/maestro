# 009 — executor brief (Phase 1, category S: Specfy traces, inventory, read only)

## Role

You are the **executor** for the Maestro repository, acting as a clean-session subagent. You have no memory of earlier sessions. You investigate and report. **You do not modify anything.** You write nothing to disk. Your return is the report.

## Task

Inventory every trace of the former Specfy tooling in the repository: its folders, files, rules, hooks, scripts, tests, docs and config references. For each trace, give the evidence and what would be affected by removing it. Do not decide what to remove.

## Acceptance criteria

1. Folder `specs/` (all subfolders `backlog/`, `completed/`, `inbox/`, `planned/`): list each top-level folder and the number of files in each, from `find`.
2. Root-level files (`*.md`, `*.yaml`, `*.json`, `*.mjs`, dotfiles such as `.maestro/`, `.github/`, `.claude/` excluding vendored skills) that contain Specfy-related rules, hooks, or guidance. For each, give `path:line` and a one-line summary.
3. Code and tests that reference `specs/` or the Specfy names. Known starting points: `src/setup/run.ts`, `tests/rename-completed-specs-untouched.test.ts`, `tests/config-schema.test.ts`. Find any others. For each, give `path:line` and the purpose of the reference.
4. Code and tests that cite requirement IDs of the form `SPEC-00NN` or `FR-`/`AC-` in comments (traceability tags). Give the number of occurrences per file, and list the distinct spec IDs found. Do not decide whether they are removed; report only.
5. Any hook (in `.maestro/hooks/`, `.claude/settings.json`, `package.json`, `scripts/`) or rule that reads, writes or validates `specs/`. Give `path:line`.
6. Docs under `docs/` and `resources/` that describe the Specfy workflow (not the Claude-only kit). Give `path:line` and a one-line summary.
7. Classify each finding as `removable` (no dependency outside the trace), `coupled` (used by code or tests that stay; list them), or `unclear`.

## Context

- Repository (absolute path): `/home/bcalmon/Projects/maestro-wt-claude-kit` (branch `feat/claude-only-workflow-kit`).
- The human said: the `specs/` folder is legacy from the former tool; remove any trace of Specfy, including folders, hooks and rules in root markdown files. The removal is decided. This inventory is the evidence required before deletion.
- Out of scope for the search: `node_modules/`, `dist/`, `.claude/skills/*` (vendored third-party skills), `docs/findings/archived/`, `docs/archive/`, `docs/tickets/CLAUDE-KIT-001/` (the ticket wiki; report only the lines that name Specfy, to be updated later).
- Spec 0021 (`specs/planned/0021-...`) is a legacy document. Do not treat its content as an authority.

## Constraints

- **Read only.** Do not create, edit, move or delete any file, including temporary files inside the repository.
- Do **not** run `npm install`, `npm ci`, `npm run build`, `npm run verify`, `npx`, or any test.
- Allowed commands: `git ls-files`, `git grep`, `git show`, `grep`, `rg`, `find`, `ls`, `cat`, `sed -n`, `wc -l`, `node -e` with `JSON.parse` for reading JSON.
- Do not read anything under `docs/tickets/CLAUDE-KIT-001/delegations/` except this brief.
- Do not change the branch; do not run `git stash`, `git commit` or `git add`.
- Do not write outside the repository. Do not touch `/home/bcalmon/Projects/maestro` (the main checkout).
- Do not propose fixes. Note any out-of-scope bug as a line in "Other observations".

## Verification

Every row must cite the command that produced its evidence. Example commands:

- `find /home/bcalmon/Projects/maestro-wt-claude-kit/specs -type f | wc -l`
- `rg -n -i "specfy|specsfy|specs/|former project tool" /home/bcalmon/Projects/maestro-wt-claude-kit --glob '!node_modules' --glob '!dist' --glob '!.claude/skills' --glob '!docs/findings/archived' --glob '!docs/archive'`
- `rg -o "SPEC-00[0-9]{2}" /home/bcalmon/Projects/maestro-wt-claude-kit/src /home/bcalmon/Projects/maestro-wt-claude-kit/tests | sort | uniq -c`

## Expected output

Return **only** this Markdown structure, in this order:

```
## Specs folder
| Folder | Files | Note |

## Root files with Specfy rules or hooks
- `path:line` — summary — classification

## Code and tests that reference specs/ or Specfy
- `path:line` — purpose — classification

## Traceability tags (SPEC-00NN, FR, AC)
| File | Occurrences | Distinct spec IDs |

## Hooks and scripts that touch specs/
- `path:line` — what it does

## Docs describing the Specfy workflow
- `path:line` — summary

## Other observations
- …

## Commands run
- `…` → result summary (one line)

## Items to verify (a verificar)
- item → checked against …
```

No other text before or after this structure.
