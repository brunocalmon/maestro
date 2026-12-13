# Requirements

## Functional

| ID | Requirement | Source |
|---|---|---|
| RF-01 | The verdict fails only on the contract or on a reproduced critical finding; the rest are observations | CLAUDE-KIT-001 `LOGBOOK.md`, 2026-12-13 |
| RF-02 | The nine criteria stay | human, 2026-12-13 |
| RF-03 | `setup` refreshes delivered files nobody edited and reports those it keeps | FIND-INT-093; human, 2026-12-13 |

## Non-functional

| ID | Attribute | Requirement |
|---|---|---|
| RNF-01 | Safety | No edit of the person is lost |
| RNF-02 | Compatibility | Records made before this change still pass `ticket check` |

## Business rules

| ID | Rule | Source |
|---|---|---|
| BR-01 | The contract is written before the artifact is judged and changes only on the human's word | ADR 0032 |

## Edge cases validated in the grilling

| # | Case | Expected behavior |
|---|---|---|
| 1 | Edited skill | kept and reported |
| 2 | File with no entry in `install.json` | kept and reported |
| 3 | Path behind a symbolic link | not replaced; never written outside the project |
| 4 | Remark outside the contract and not critical | observation; criterion stays `PASS` |
| 5 | `.agents` links to `.claude` | refreshed; neither `setup` nor `doctor` reports it |
| 6 | Workflow skill with its own source in `.agents/skills` | the projection fills it; the delivery lists the folder as kept |
| 7 | Project with the old docs layout | ticket templates wait for `docs migrate`: neither written, replaced nor listed |
