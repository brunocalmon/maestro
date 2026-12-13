# Methodology

- **Discovery:** the agreement recorded in CLAUDE-KIT-001 and FIND-INT-093; the
  code of the delivery and of the agent seeding.
- **Review:** executor implements, Antagonist audits, each in a new session.
- **Decisions:** one ADR per decision.
- **Tests:** TDD with real temporary folders, no mocks.
- **Idempotency:** a second `setup` changes nothing.
