## Summary
Created, uncommitted and unstaged, in `/home/bcalmon/Projects/maestro-wt-phase3/docs/workflow/`:
- `spec.md`: English translation of the source README with D-A to D-F applied.
- `visuals/01-mini-world.svg`, `02-pipeline.svg`, `03-wiki.svg`, `04-e2e-validation.svg`.

`enforcement-matrix.md` was not created. I wrote only there and in the scratchpad. Label fit in the SVGs is estimated by script, not checked visually.

## Changed meaning
**Header and index**
- Added the "Adaptation" line: adapted from 2.2, describes the target workflow, `enforcement-matrix.md` says what is enforced today (task).
- Removed the appendix row from the index (D-F).
- Removed "VS Code, Obsidian" from the Visuals line (acceptance criterion 4, not one of D-A to D-F).

**D-A, antagonist**
- §2 narrative and glossary, RF-10, principle 3, §5.7 and §6 Phase 2 now say it is mandatory by default.
- §5.4 has the full rule (optional per project, triggers, skips recorded, key planned for Phase 5) and the single ADR 0018 sentence.
- §7.3 has a new Mermaid note. SVG 01 has "default: mandatory". SVG 02 has a new subtitle line.

**D-B, language**
- The `## Orchestration plan` heading is used in RF-28, §5.2, §5.10, §7.3 and SVGs where affected.
- §5.9 item 5 says "here, English" instead of "here, Portuguese".

**D-C, ADR location**
- Changed in the glossary, §5.1 tree (`docs/adr/` added), §5.2 `adr/` row, §5.3 "Location", the §7.3 Mermaid write step, and the D9 note (ADR 0020).
- SVG 01 now reads `adr/000-index → docs/adr/`. The SVG 03 `adr/` box points to `docs/adr/NNNN-<slug>.md`.

**D-D, ADR format**
- `Not applicable` with the reason is allowed (glossary, RF-08, §5.3).
- §5.3 states the statuses and that this format prevails over the `domain-modeling` skill.

**D-E, branches**
- Changed in RF-01, a new "Branches" paragraph in §5.1, SVG 01 ("BY DEFAULT") and SVG 02 Phase 0.

**D-F, links**
- §8 now points to `enforcement-matrix.md`, described as "what of this spec is enforced today" (the source described a gap map).
- L1 and L5 point there too, reworded to match.
- L4 existed only for the appendix. The ID is kept as a "Removed" row.

**Other**
- D10 in both §9 tables: "no other IDEs, external agents or local models" became "Claude Code is the only agent tool and model source", and "external delegation" became "wider delegation" (criterion 4).
- §5.9 item 3 and the image links use the new SVG names.
- Where "Phase 5" of the config settings could be confused with the workflow's Phase 5, §5.1 and §5.4 say it is a phase of building the kit.

## Verification
```
          RF  RNF  D1-D17  L rows  mermaid  table rows  headings
source    28  15   17      12      6        257         38
spec.md   28  15   17      12      6        256         38   (-1 row = appendix)
```
Headings match one to one, in order (source || spec), trimmed:
```
# ... Especificação || # ... Specification
1 Contexto e problema || Context and problem (1.1-1.3)
2 Minimundo || Mini-world (Glossário || Glossary)
3 Requisitos || Requirements (3.1, 3.2)
4 Core — princípios invariantes || Core — invariant principles
5 Interfaces || Interfaces (5.1-5.11)
6 High-level design || same (Modos de execução || Execution modes)
7 Deep dives || same (7.1-7.9)
8 Aplicação em ferramentas || Application to tools
9 Histórico de decisões da spec || Spec decision history
10 Lacunas e pontos em aberto || Gaps and open points
```
- Portuguese grep on `docs/workflow/`: no matches (exit 1).
- Grep for other IDE, external agent CLI and local model terms: no matches.
- XML parse: all four SVGs OK. `rect`, `path`, `circle`, `line`, `marker` and `svg` attributes are identical to the source. Only text changed or was added.
- Overflow estimate: one flag, "Antagonist default: mandatory" in SVG 01. It is a false positive: the script sized the 11px suffix at 15px, and the real estimate ends near x=836 in a box ending at 870.
- Relative links and anchors: all OK except `enforcement-matrix.md`, which is expected.
- Cold Start: the same 6 steps in §7.2 and `03-wiki.svg`.
```
git status --short
?? docs/tickets/CLAUDE-KIT-001/delegations/022-executor-brief.md
?? docs/workflow/
```

## Notes
1. **Gates when the antagonist is skipped are undefined.** These still require `APPROVED` or 9×PASS, with the source meaning kept: RF-11, the §5.3 state diagram, the §5.7 `ticket-analyze` exit, the §6 Phase 2 gate, the §7.3 loop and SVG 02. A project with an optional antagonist could not pass them as written.
2. **Where a skip is recorded is not specified** by D-A. The spec only says it is recorded.
3. **ADR references do not resolve today.** `docs/adr/` does not exist. ADR 0018 is at `docs/tickets/CLAUDE-KIT-001/adr/0018-working-agreement-pair-and-phase-gate.md`, and I found no ADR 0020. I wrote both as plain text or inline code, not links, using the path the brief gave. Either the ADRs need to move or be written, or the references need changing.
4. **Language of target projects.** §5.9 item 5 still says a document follows the language of its repository. D-B also fixes names such as `## Orchestration plan` in English. Whether those fixed names stay English in a non-English project is not settled.
5. **L5 still says "(action prompt)".** It is translated as in the source, but nothing in this repository is identified by that name.
6. **D8** ("anti-truncation directive in the prompt") is kept as history. It may refer to the removed appendix prompt, but the source does not say so.
