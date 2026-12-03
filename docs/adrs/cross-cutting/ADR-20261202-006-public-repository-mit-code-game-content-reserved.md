# ADR-20261202-006: Public repository, MIT code, game content reserved

- **Status:** Accepted
- **Date:** 2026-12-02
- **Domain:** cross-cutting
- **Tags:** LICENSE,REPOSITORY,CONTENT
- **Decided by:** Jeramie Brown
- **Last Reviewed:** 2026-12-02
- **Next Review:** 2027-06-02

## Context

Foundry installs systems from a public manifest URL. Jeramie's public repositories use the MIT license. The compendium content is the text of the Synterra books.

## Decision

Host the system in the public repository TheWingedLancer/synterra. Code is MIT licensed. Game text, setting and compendium content are copyright Jeramie Brown, all rights reserved, as set out in `LICENSE`.

## Alternatives considered

A private repository until release. Avoids the question for now, but Foundry install links need a public manifest URL, and content would need separating later anyway.

## Consequences

Anyone can read and reuse the code. The book content stays protected, and pack sources in the repository are covered by the reserved-content terms.

## Change log

- 2026-12-02: Accepted.
