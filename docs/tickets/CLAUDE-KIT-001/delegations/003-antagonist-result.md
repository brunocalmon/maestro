## Criteria
1. Requirement completeness: WARN — `docs/tickets/CLAUDE-KIT-001/OVERVIEW.md:21`, `REQUIREMENTS.md:17`, `OVERVIEW.md:32-36` — Problem, phases 0-9, scope and out-of-scope are defined (`OVERVIEW.md:10-36`). Phase 0 is still one line, "Baseline and preparation (grilling, wiki, delegation review)". It has no numbered items and no deliverables. `REQUIREMENTS.md:17` says the global acceptance criteria are "tracked in OVERVIEW.md and LOGBOOK.md", but `OVERVIEW.md` has none. They live in an external "prompt".
2. ADR granularity: PASS — `adr/000-index.md:9-22`, `adr/0010-claude-only.md:1-28` — There is one file per decision D10-D17 (8 files). The index maps each file to its spec decision and status, and the file name rule is stated (`000-index.md:11`). The ADR bodies are skeletons ("To be written in Phase 3", `0010:20`). The criterion asks for granularity, index and status, not for body text, and the Wiki says the spec is not in the repo (`0010:16`).
3. Contract and schema rigor: WARN — `METHODOLOGY.md:43-74`, `adr/0010-claude-only.md:2-5`, `adr/000-index.md:2-4` — Ticket status values, the transition chain, the ADR status values, the `NNN` rule and the verdict regex (`METHODOLOGY.md:74`) are now defined. These gaps remain:
   - The exit from `BLOCKED` is undefined (`:57`).
   - Nothing says who moves `DRAFT → ANALYSIS` or which gate triggers it.
   - The template at `:47-54` has `mode`, but the ADR pages carry an undeclared `adr:` field and no `mode` (`0010:2-5`).
   - `adr/000-index.md:3` uses `status: PROPOSED`, which is neither the ticket status nor an ADR status.
   - Every page except `INDEX.md` carries `status: DRAFT`, but the ticket status is said to live on `INDEX.md` (`:57`). No sync rule exists.
   - ADR status is held in three places: the front matter, the `## Status` body and the index table. No rule keeps them consistent.
4. Concurrency and idempotency: WARN — `METHODOLOGY.md:65-68` — The counter, the blocked-call number, the append-only rule and the correction mechanism are defined. These gaps remain:
   - Nothing says whether a re-review round takes a new `NNN`. In practice round 2 is 003, but no rule says so.
   - A blocked retry reuses the number, but `-blocked.md` and a later `-result.md` for the same `NNN` is not addressed. The 001 history shows that case (`LOGBOOK.md:62` and `:80`).
   - There is no rule for re-running `npm run verify` or overwriting `baseline-verify.txt`.
   - `:68` admits that append-only is only "checked ... by reading the file".
5. Edge cases: PASS — `METHODOLOGY.md:76-82` — All five cases have a rule: blocked delegation (one retry, then `-blocked.md`, log, ask the human), red baseline, unanswered question, round limit and model deviation. The rules are terse but unambiguous enough.
6. Regression risk and overlaps: WARN — `FINDINGS.md:15-16`, `LOGBOOK.md:112-117`, `LOGBOOK.md:146`, `adr/000-index.md:24` — The gates for the two findings are stated: FIND-INT-007 goes to Phase 5/6 (`LOGBOOK.md:147`) and FIND-INT-006 gates Phase 9 (`:146`). These gaps remain:
   - The fix phase for FIND-INT-006 is only "a phase with its own plan".
   - The four out-of-scope observations (`LOGBOOK.md:114-117`: PROJECT.md counts, SPEC-0019 numbering, `install.json` drift, `doctor` exit code) are not in `FINDINGS.md`. They overlap Phase 8 docs and Phase 3 `docs/adr/`, with no stated plan.
   - There is no collision plan for ADR numbering when `adr/` is copied to `docs/adr/README.md` (`000-index.md:24`) while the code cites SPEC-0025 (`LOGBOOK.md:115`).
7. Methodological compliance: FAIL — `OVERVIEW.md:30`, `INDEX.md:12-13`, `INDEX.md:23`, `METHODOLOGY.md:21`, `QUESTIONS.md:28-30,35`, `METHODOLOGY.md:41` — Several stale or contradictory statements remain:
   - `OVERVIEW.md:30` says "Phase 9 ... no PR, no push without approval". This contradicts mode `full`, where maestro opens the PR and pushes (`QUESTIONS.md:59`, `INDEX.md:12-13`).
   - `INDEX.md:23` says the ADRs "are to be recorded here", but they are written.
   - `METHODOLOGY.md:21` states defaults of "executor `sonnet`, antagonist `sonnet`". `QUESTIONS.md:29-35` says defaults come only from the config, and the config has `subagents: []`. The executor was run as `haiku` (`LOGBOOK.md:60`).
   - `METHODOLOGY.md:41` lists only 001 and 002, though 003 is in progress.
   - `LOGBOOK.md:26` and `:28` still say `mode: local` and "No delegation has been made". They are corrected only partly, by the entry at `:140`, which names the stale line.
8. Strict testability without mocks: WARN — `METHODOLOGY.md:68,74,78` — The following can be checked by a file read or a command:
   - the verdict regex, the front matter keys and the `NNN` file names;
   - the ADR index file mapping.

   These cannot be checked mechanically:
   - "never does the delegated work itself" (`:78`);
   - "cheapest model" (`:21`);
   - append-only;
   - "the human records a decision" (`:79`).

   No check command is written down for any rule.
9. Traceability and acceptance criteria: FAIL — `REQUIREMENTS.md:17`, `OVERVIEW.md:19-30`, `QUESTIONS.md:16-59`, `LOGBOOK.md:146-148` — The traceability of decisions is good. Q1-Q6 map to LOGBOOK entries, and the finding decisions map to LOGBOOK and the finding files. Phase 0 acceptance criteria are not measurable in the Wiki. There is no definition of the "Phase 0 gate" or of "Phase 0 item 1-7", and `REQUIREMENTS.md:17` points to pages that contain none. RF/RNF IDs are deferred to Phase 3. ADR traceability points to "the task prompt" and to an external spec path (`REFERENCES.md:12`), neither of which is in the repo.

## Previous findings
- 1: resolved — `adr/000-index.md:15-22`, `adr/0010…0017` — Eight ADR files exist with front matter, a status, a source and a decision, and the index maps them one-to-one.
- 2: resolved — `METHODOLOGY.md:43-61` — Status values, transitions, who moves what, and front matter on all pages are defined. The residual gaps are listed under criterion 3 (`BLOCKED` exit, `DRAFT → ANALYSIS`, `adr:` field, status sync).
- 3: resolved — `METHODOLOGY.md:41`, `LOGBOOK.md:140-141` — Both stale statements are corrected. The METHODOLOGY line is fixed in place. The LOGBOOK line stays as history, and a dated entry names and corrects it. Other stale statements remain (see criterion 7).
- 4: resolved — `METHODOLOGY.md:65-82` — The `NNN` rule, blocked call, red baseline, unanswered question and round limit now have rules. The ambiguities left are under criterion 4.
- 5: still open — `OVERVIEW.md:21`, `LOGBOOK.md:26,28,30` — `rg "Phase 0 item"` finds the term only in the LOGBOOK and in `FINDINGS.md:16`, never defined in the Wiki. `OVERVIEW.md:21` does not enumerate the items.
- 6: still open — `docs/findings/internal/FIND-INT-006-baseline-verify-falha-no-readme-homepage.md:1-12`, `FIND-INT-007-…md:1-12`, `.maestro/config.yaml:1-3` — Both findings are still in Portuguese. The config says `default: en_US` with `exceptions: []`.

## Findings to raise
- HIGH, `docs/tickets/CLAUDE-KIT-001/OVERVIEW.md:30`: Phase 9 says "no PR, no push without approval". This contradicts mode `full` (`QUESTIONS.md:59`, `INDEX.md:12-13`). The stale statement was not corrected.
- HIGH, `docs/tickets/CLAUDE-KIT-001/REQUIREMENTS.md:17` and `OVERVIEW.md:21`: the Phase 0 items, deliverables, gate and acceptance criteria are not defined in the Wiki. The pointer to "OVERVIEW.md and LOGBOOK.md" leads nowhere.
- MEDIUM, `docs/tickets/CLAUDE-KIT-001/METHODOLOGY.md:21` against `QUESTIONS.md:28-35`: the rule names the defaults `sonnet` and `sonnet`, but the Q5 rule says defaults come only from the config. The config registers no subagents, and executor 001 ran as `haiku`.
- MEDIUM, `docs/tickets/CLAUDE-KIT-001/INDEX.md:23` and `ARCHITECTURE.md:13`: "ADRs ... are to be recorded here" and "to be confirmed by ADRs" are stale now that the ADR files exist.
- MEDIUM, `docs/tickets/CLAUDE-KIT-001/adr/0010-claude-only.md:2-5`, `adr/000-index.md:3` and `METHODOLOGY.md:47-54`: the ADR front matter (`adr:`, no `mode`) and the index front matter (`status: PROPOSED`) do not match the template. ADR status is held in three places, with no sync rule.
- MEDIUM, `docs/tickets/CLAUDE-KIT-001/METHODOLOGY.md:57`: the exit from `BLOCKED` is undefined, and the transition `DRAFT → ANALYSIS` has no owner or gate.
- MEDIUM, `docs/tickets/CLAUDE-KIT-001/LOGBOOK.md:60` (and `:140`): the AUDIT section is quoted as "Plano de orquestração" and the quotes "aprovo", "a verificar" are in Portuguese. This is probably the same language issue as FIND-INT-006/007. `AUDIT.md` was not read because it is excluded, so it is unconfirmed.
- LOW, `docs/findings/internal/FIND-INT-006-baseline-verify-falha-no-readme-homepage.md:10-11`: "Fix definitivo: Não avaliado" and "Novo ticket? Sim, ou decidir…" were not updated after the human decision recorded at line 6. `docs/findings/internal/FIND-INT-006…md:9` cites "regra 2", a prompt rule that is not in the Wiki.
- LOW, `docs/tickets/CLAUDE-KIT-001/FINDINGS.md:15-16`: the findings show `open` with the human decisions recorded only in the finding files and the LOGBOOK. The four observations at `LOGBOOK.md:112-117` are in neither.
- LOW, `docs/tickets/CLAUDE-KIT-001/METHODOLOGY.md:41`: the delegation list is stale (001, 002 only; 003 is in progress).
- LOW, `docs/tickets/CLAUDE-KIT-001/METHODOLOGY.md:79`: "decision, not a deferral without owner" is satisfied for FIND-INT-006 by a decision that defers the fix to an unnamed phase (`LOGBOOK.md:146`). It is unclear whether the Phase 0 gate may pass.

## Commands run
- `wc -l` on all reviewed pages and `cat -n` on INDEX, OVERVIEW, REQUIREMENTS, ARCHITECTURE, METHODOLOGY → read in full (line numbers above).
- `cat -n` on `adr/000-index.md`, `0010`, `0013`, `0017`, QUESTIONS, FINDINGS, REFERENCES, LOGBOOK; `head -5` and `tail -15` on `baseline-verify.txt` → read. ADR files 0011, 0012, 0014-0016 were not opened. Their front matter was checked with `rg` and matches the sampled ones.
- `rg -n "^(status|ticket|date|decision|id):" adr` → all ADRs `status: PROPOSED`, `ticket` present, and `000-index.md` `status: PROPOSED`.
- `rg -n "Phase 0 item|item [0-9]" docs/tickets/CLAUDE-KIT-001 --glob '!delegations/**' --glob '!AUDIT.md'` → the term is not defined anywhere in the Wiki; it appears only in `LOGBOOK.md` and `FINDINGS.md:16`. The `delegations/` files that matched (including the 002 result) appeared in the output before the glob took effect; I did not use their content, other than seeing a prior-round line.
- `cat -n docs/findings/internal/FIND-INT-006*.md` and `FIND-INT-007*.md` → both in Portuguese.
- `rg -n -A4 "^language" .maestro/config.yaml` → `default: en_US`, `exceptions: []`.
- `ls docs/tickets/CLAUDE-KIT-001 docs/tickets/CLAUDE-KIT-001/adr` → 8 ADR files plus `000-index.md`, and the expected pages.

VERDICT: CHANGES_REQUIRED
