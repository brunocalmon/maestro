# Checklist — open points of the analysis

One point at a time, in this order, one commit each. Sources: results 004 and 005.

| # | Priority | Point | State |
|---|---|---|---|
| 1 | writes outside the project | the skill projection writes through a symbolic link | done: reproduced, ADR 0034 proposed, AC-07 covers it |
| 2 | criteria contradict (`FAIL`) | AC-05 against AC-06 and AC-07 | done: exceptions stated |
| 3 | one decision per ADR | the projection rule inside ADR 0033 | done: moved to ADR 0034 |
| 4 | two readers, two results | ADR 0032: when a contract closes | done: an `APPROVED` round closes it |
| 5 | two readers, two results | ADR 0032: whose evidence counts | done: its own, or the maestro's output for a command it may not run |
| 6 | cheap observations | wording of ADR 0032 and 0033, criteria without a trace | done |
| 7 | gate | audit round 5 | done: not approved, 4 points (result 005) |
| 8 | broken install | a skill with a linked source would not be installed | done: a source that cannot be copied does not count as separate |
| 9 | false claim | ADR 0034 promises more than the projection can | done: the claim is limited to the projection; the bundled writer stays out of scope |
| 10 | criteria contradict | AC-06 against the projection of ADR 0033 | done: delivery and projection stated apart |
| 11 | criteria contradict | the second run of AC-05 rewrites `install.json` | done: limited to delivered files and their entries |
| 12 | gate | audit round 6, on the human's word | done: not approved, 1 point (result 006) |
| 13 | criteria cannot be verified | ticket templates in the old docs layout (AC-05, AC-06) | done: they wait for `docs migrate`, as the code does today |
| 14 | gate | audit round 7, on the human's word | done: not approved, 2 points (result 007) |
| 15 | edit lost | ADR 0034 does not protect an edited or unrecorded copy | done: the decision replaces only a recorded, unedited copy |
| 16 | criteria cannot be verified | AC-06 does not name the files it covers | done: delivered files, as ADR 0033 defines them |
| 17 | gate | audit round 8, on the human's word | open |
