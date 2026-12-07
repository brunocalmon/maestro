## Role

You are the executor for CLAUDE-KIT-001 in `/home/bcalmon/Projects/maestro-wt-phase3`
(branch `feat/claude-kit-phase3`). You have no memory of earlier work. You create files
in the working tree. You do not commit, do not `git add`, do not `git stash`, do not push.

## Task

Bring the workflow spec into the repository, in English, with the decisions below applied.

Source (read-only, outside the repository, in Portuguese):
`/home/bcalmon/distrobox/dev-env/Documents/fluff/agentic-workflow-spec/` — `README.md` and `visuals/*.svg`.

Deliver:

1. `docs/workflow/spec.md`: a complete, faithful English translation of the source `README.md`. Nothing is
   summarized or dropped. Keep section numbers, tables, IDs (RF-, RNF-, D, D-, L) and all six Mermaid blocks
   (translate their labels).
2. `docs/workflow/visuals/`: the four SVGs with English labels, renamed `01-mini-world.svg`,
   `02-pipeline.svg`, `03-wiki.svg`, `04-e2e-validation.svg`.

Apply these decisions to the text, the Mermaid blocks and the SVGs wherever they are affected. They are the
only permitted changes of meaning.

- **D-A, antagonist.** The antagonist is mandatory by default. A project can make it optional in
  `.maestro/config.yaml`. That setting does not exist yet (planned for Phase 5); do not invent a key name.
  When optional, it runs on risk, ambiguity or the human's request, and each skip is recorded. State once
  that `docs/adr/0018-working-agreement-pair-and-phase-gate.md` governs only how this repository builds the
  kit, not the workflow the spec describes.
- **D-B, language.** Everything is English, including names the source fixes, such as the
  `## Plano de orquestração` heading (`## Orchestration plan`). No Portuguese version is kept.
- **D-C, ADR location.** ADRs live by default in `docs/adr/`, one sequential `NNNN` series for the project.
  A ticket's `docs/<ticket>/adr/000-index.md` links to the ADRs of that ticket; the ticket folder holds no
  ADR files. The location can be changed in `.maestro/config.yaml` (planned, Phase 5). In the table of
  spec decisions, keep D9 as history and note that ADR 0020 amends the location.
- **D-D, ADR format.** The six fields of source §5.3, status `PROPOSED | ACCEPTED | REJECTED | SUPERSEDED`.
  "Contracts and payloads" may say `Not applicable` with the reason. This format prevails over the one in the
  installed `domain-modeling` skill.
- **D-E, branches.** One branch and PR per ticket by default, `feat/<ticket-id>`. `.maestro/config.yaml`
  (planned, Phase 5) can change the prefix and allow a ticket to be split into several sequential PRs.
- **D-F, links.** §8 points to `enforcement-matrix.md` (same folder; it is written separately, do not create
  it) instead of `maestro-gap-analysis.md`. Every other link to the gap analysis points there too, with text
  that stays true. Remove the link to `appendix/A-prompt-kit-v3.md` and any sentence that only exists for it.

Near the top of the spec, say that it is adapted from version 2.2 of the source, that it describes the target
workflow, and that `enforcement-matrix.md` says what is enforced today.

## Acceptance criteria

1. `spec.md` has RF-01 to RF-28, RNF-01 to RNF-15, D1 to D17, every section of the source, and 6 Mermaid blocks.
2. Every difference in meaning from the source follows from D-A to D-F. List each one under Changed meaning,
   with its section and decision.
3. No Portuguese text remains in `docs/workflow/`.
4. No mention of another IDE, external agent CLI or local model.
5. Every relative link resolves, except the ones to `enforcement-matrix.md`.
6. The four SVGs are well-formed XML, with the same shapes and layout as the source. English labels fit
   inside their boxes: no renderer is available, so compare label length with box width and shorten the
   wording, or adjust font size or box size, where a label is likely to overflow.
7. The Cold Start in `03-wiki.svg` and in the text has the same 6 steps.

## Context

- `.maestro/config.yaml` sets documents to `en_US`.
- The product is Claude Code only. The workflow is not yet implemented; later phases build it.
- If the source contradicts itself, or a decision above conflicts with a part of the source in a way these
  instructions do not settle, keep the source's meaning there and report it under Notes. Do not decide it.

## Constraints

- Write only under `docs/workflow/`. Temporary files go in
  `/tmp/claude-1000/s/166915131296/scratchpad`.
- Do not edit the source folder.
- Do not install anything. Do not run `maestro setup` or a documentation generator.

## Verification

Run and include trimmed output:
- counts of distinct RF and RNF IDs and of ```` ```mermaid ```` fences, in the source and in `spec.md`;
- the list of headings of both, side by side or one after the other;
- `grep -rn -P '(ção|ções|não|você|então|ã|õ|ç)' docs/workflow/`;
- `python3 -c` XML parse of each SVG;
- a script check of every relative link in `spec.md`;
- `git status --short`.

## Expected output

Markdown with these headings, in order: `## Summary`, `## Changed meaning`, `## Verification`,
`## Notes` (ambiguities and anything for the maestro to decide; `none` if none).
