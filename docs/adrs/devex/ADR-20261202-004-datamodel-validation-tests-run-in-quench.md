# ADR-20261202-004: DataModel validation tests run in Quench

- **Status:** Accepted
- **Date:** 2026-12-02
- **Domain:** devex
- **Tags:** TESTING,QUENCH,CI,FOUNDRY
- **Decided by:** Jeramie Brown
- **Last Reviewed:** 2026-12-02
- **Next Review:** 2027-06-02

## Context

The Testing Strategy requires automated tests for DataModel schema validation. Foundry's data classes are part of the licensed Foundry install and aren't available on a public CI runner.

## Decision

Run DataModel validation, derived-data and Active Effect tests with Quench in a local test world before each release. CI runs the Vitest unit tests for every pure rules function on every push. The release checklist in `docs/testing.md` records the Quench run.

## Alternatives considered

Install Foundry on the CI runner. Schema tests would run on every push, but it needs a Foundry license key stored as a CI secret and a download step on every run.

## Consequences

Schema regressions are caught at release time rather than on each push. Keeping derived logic in pure helpers limits what only Quench can catch.

## Change log

- 2026-12-02: Accepted.
