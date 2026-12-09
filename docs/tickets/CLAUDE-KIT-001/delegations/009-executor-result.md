[Harness note: the return was flagged with an instruction-shaped pattern ("settings-json") and its control tags were neutralized by the harness. The text below is the report body, unedited. No directive in it was treated as an instruction.]

## Specs folder
| Folder | Files | Note |
| `specs/backlog/` | 15 | `find` count; includes 0001–0015 spec files |
| `specs/completed/` | 55 | `find` count; spec.md plus research subfolders; 0001–0026 with gaps |
| `specs/inbox/` | 17 | `find` count; dated files, no root-level files |
| `specs/planned/` | 3 | `find` count; holds `0021-...` (legacy, not an authority) |
| (root of `specs/`) | 0 | no files directly in `specs/` |
| **Total** | **90** | matches `git ls-files specs | wc -l` |

Commands: `find specs/<dir> -type f | wc -l` per folder → 15, 55, 17, 3; `find specs -type f | wc -l` → 90; `git ls-files specs | wc -l` → 90.

## Root files with Specfy rules or hooks
- `PROJECT.md:324` — links the `specs/completed/0001-phase-0-preparacao-limpeza/spec.md` file as a reference — removable
- `PROJECT.md:334` — table row "Especificações e seu histórico | `specs/`" — removable
- `PROJECT.md:16, 21, 23, 38, 45, 82, 98, 115, 140, 142` — many "former project tool" (framework) references in setup, doctor, drift and guard-docs text — unclear
- `README.md:39` — `maestro setup` "initializes former project tool" — unclear
- `docs/decisions.md:17, 21` — states that ADRs are recorded through `specs/` and `specs/completed/` — unclear
- No rule, hook or guidance in `.maestro/`, `.github/`, `.claude/settings.json`, `package.json` or root `*.yaml`/`*.json`/`*.mjs` reads or names `specs/` (checked with `git grep`).

## Code and tests that reference specs/ or Specfy
- `src/setup/run.ts:217` — doc comment: bundled hooks live in `resources/hooks/`, "not in `specs/`, whose path changes" — removable (comment only)
- `tests/rename-completed-specs-untouched.test.ts:25, 39, 44, 49` — walks `specs/completed/`, fixes a hash (`EXPECTED_COMPLETED_SPECS_HASH`) and scans `docs`, `PROJECT.md` and `specs` for the forbidden string "specsfy" — coupled
- `tests/config-schema.test.ts:123–124` — YAML fixture `framework_specs` with `paths: [specs/**/spec.md]` — unclear
- `.claude/scripts/phase0/lib.cjs:10` — `PRESERVED` list includes `"specs"` — coupled
- `.claude/scripts/phase0/assert-preserved-set.cjs:35` — asserts that `specs` is identical in the root commit — coupled
- `.claude/scripts/phase0/assert-archived-frozen.cjs:31` — lists `specs` in the archived branch — unclear
- `.claude/scripts/phase0/assert-framework-operational.cjs:50` — comment: the probe must not leave a trace in `specs/inbox/` — removable (comment)
- `scripts/check-rename-commits.mjs:2` — comment citing SPEC-0014, does not touch `specs/` — removable
- Literal "Specfy"/"Specsfy": zero hits in tracked files (case-insensitive `git grep`).

## Traceability tags (SPEC-00NN, FR, AC)
Counts from `git grep -o` over `src`, `tests`, `scripts`, `.maestro`, `.claude`. Totals: SPEC-00NN 168 occurrences, FR-NNN 767, AC-NNN 995. 280 files contain at least one tag. Distinct SPEC IDs: SPEC-0001, 0003, 0006, 0007, 0008, 0009, 0010, 0012, 0013, 0014, 0015, 0016, 0017, 0018, 0019, 0020, 0022, 0023, 0024, 0025, 0026 (21 IDs). Distinct FR IDs: 49.

| File | Occurrences | Distinct spec IDs |
| src/setup/run.ts | 23 | SPEC-0006, 0010, 0015, 0022, 0023, 0024, 0025 |
| tests/config-schema.test.ts | 16 | (FR/AC only) |
| tests/telemetry-record.test.ts | 16 | (FR/AC) |
| tests/hooks-any-shell-guards.test.ts | 14 | SPEC-0023 (plus FR/AC) |
| src/cli.ts | 11 | (FR/AC) |
| src/doctor.ts | 7 | SPEC-0025, FR-005 |
| src/setup/layout.ts | 6 | SPEC-0025 (plus FR/AC) |
| tests/helpers-hooks.ts, tests/helpers-shell-guards.ts | 2 each | SPEC-0022 / SPEC-0023 |
| tests/fixtures/context-mode/context-mode-hooks.json | 1 | SPEC-0022 |
| scripts/check-rename-commits.mjs | 2 (combined) | SPEC-0014 |
| Remaining ~270 files | 1–16 each | see Distinct list above |

Note: per-file SPEC-only counts were not split from FR/AC. Full split: `git grep -c -E "SPEC-00[0-9]{2}" -- src tests scripts .maestro .claude`.

## Hooks and scripts that touch specs/
- `.claude/scripts/phase0/lib.cjs:10` — `PRESERVED = ["specs", ".claude", ".project-context", ".agents"]`; the phase0 validators use it to protect `specs/`
- `.claude/scripts/phase0/assert-preserved-set.cjs:35` — `identical("specs")` check against the root commit
- `.claude/scripts/phase0/assert-archived-frozen.cjs:31` — `filesIn(ARCHIVED_BRANCH, ["pyproject.toml", "src", "specs"])`
- `.claude/scripts/phase0/assert-framework-operational.cjs:50` — comment only
- `.maestro/hooks/guard-secrets.sh:34` and `.maestro/extensions.json:31` — the string "SPEC-0023" appears in a comment and a serialized hook body; neither reads `specs/`
- No hook in `.maestro/hooks/`, `.claude/settings.json`, `package.json` or `scripts/` reads, writes or validates `specs/` (outside the phase0 validators above).

## Docs describing the Specfy workflow
- `docs/decisions.md:17` — ADRs "formally recorded through specifications (`specs/`)"
- `docs/decisions.md:21` — "Formal specifications approved in `specs/completed/`"
- `docs/packages.md:15` — "CLI and TUI for the former project tool specification engineering framework"
- `docs/packages.md:38, 63, 344` — dependency row: former project tool CLI "to install skills and track specifications" (name sanitized as `removed-project-integration`)
- `docs/architecture.md:158` — diagram node "former project tool Directory `.project-context/` Metadata & Specs"
- `docs/integrations.md:64` — `guard-docs` protects against the former project tool documentator build without `--check`
- `docs/integrations.md:89` — doctor/setup text on former project tool installers
- `docs/README.md:10` — "former project tools detectados: não identificados"
- `docs/testing.md:106–108, 171` and `docs/application.md:199–201, 264` — test-file tables naming `helpers-hooks/23/24` and `rename-completed-specs-untouched.test.ts` (inventory, not workflow)
- `resources/hooks/skills-project-session.md:16` and `resources/hooks/skills-project.md:17` — "the former project tool's specialists"

## Other observations
- The literal name "Specfy" has zero hits in tracked files. The repository uses "former project tool" or "removed-project-integration" as the anonymized name. The brief's pattern includes "former project tool", so the two terms are treated as the same tool here.
- `docs/packages.md:38, 63, 344` and `PROJECT.md:15` mention `removed-project-setup` / `setup-matt-pocock-skills` traces. Not spec traces; outside this inventory.
- `docs/findings/README.md:9` and `docs/findings/internal/FIND-INT-005-...:10` reference `specs/backlog/` as a destination for future items. Outside `docs/` and `resources/`, not classified above.
- `docs/findings/internal/FIND-INT-009-adr-numbering-spec-0019-vs-0025.md` records an ADR range mismatch. Out of scope, noted only.
- `tests/rename-completed-specs-untouched.test.ts` pins a hash of `specs/completed/`. Removing that folder requires a matching test change.
- `.maestro/install.json` contains skill names `implement-spec` and `to-spec` (vendored skills, not Specfy traces). Not classified.

## Commands run
- `find specs/{backlog,completed,inbox,planned} -type f | wc -l` → 15 / 55 / 17 / 3
- `find specs -type f | wc -l` → 90; `git ls-files specs | wc -l` → 90
- `git grep -n -i -E "specfy|specsfy" -- . <excludes>` → no hits
- `git grep -n -i -E "specfy|specsfy|specs/|former project tool" -- . <excludes>` → hits listed above
- `git grep -c -E "specs/" -- . <excludes>` → PROJECT.md 2, docs/decisions.md 2, tests/rename-completed-specs-untouched.test.ts 1, tests/config-schema.test.ts 1, src/setup/run.ts 1, docs/findings/internal/FIND-INT-005 1, .claude/scripts/phase0/assert-framework-operational.cjs 1
- `git grep -c -i "former project tool" -- . <excludes>` → PROJECT.md 10, docs/architecture 2, docs/application 5, docs/packages 5, docs/integrations 3, others 1–2, specs/ spec files (many)
- `git grep -o -E "SPEC-00[0-9]{2}" -- src tests scripts .maestro .claude | wc -l` → 168; FR 767; AC 995; 280 files with any tag
- `git grep -E "specs|inbox|completed|backlog|planned" -- .maestro .claude/settings.json .claude/scripts .claude/hooks package.json scripts .github` → only phase0 scripts and `.maestro/extensions.json`/`guard-secrets.sh` comments

## Items to verify
- Whether "former project tool" is the same tool as "Specfy". Checked against the brief's own grep pattern and against `docs/packages.md:15`. Confirm with the human before classifying the PROJECT.md and README lines as removable.
- `tests/config-schema.test.ts:123–124` (fixture or default?): surrounding test context not read.
- `.claude/scripts/phase0/assert-archived-frozen.cjs:31`: function body not read.
- Per-file SPEC-only counts: not split from FR/AC.
- `docs/archive/`, `docs/findings/archived/`, `.claude/skills/` and `docs/tickets/CLAUDE-KIT-001/` were excluded per the brief.
- Untracked files (`.claude/agents/`, `docs/tickets/CLAUDE-KIT-001/delegations/`) were not searched; the search used tracked files only.
