# ADR-20261202-003: JavaScript with JSDoc, no compile step

- **Status:** Accepted
- **Date:** 2026-12-02
- **Domain:** devex
- **Tags:** LANGUAGE,TOOLING,FOUNDRY
- **Decided by:** Jeramie Brown
- **Last Reviewed:** 2026-12-02
- **Next Review:** 2027-06-02

## Context

The Code Standards allow JavaScript or TypeScript and prefer JavaScript for Foundry packages without a build step. The system already has one build step: compiling compendium packs with the Foundry CLI at release.

## Decision

Write the system in JavaScript (ES2022 modules) with JSDoc on exported APIs and `// @ts-check` in every file. Foundry types may be added later through the community typings as a dev dependency, without a build step.

## Alternatives considered

TypeScript. Stronger type checking, but every change would need a compile before Foundry can load it, and the release pipeline would grow a second build step.

## Consequences

Source files load in Foundry as they are. Type safety relies on JSDoc and editor checking, so the rules helpers carry full JSDoc and Vitest coverage.

## Change log

- 2026-12-02: Accepted.
