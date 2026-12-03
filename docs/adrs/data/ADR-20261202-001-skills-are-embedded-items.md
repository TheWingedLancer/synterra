# ADR-20261202-001: Skills are embedded items

- **Status:** Accepted
- **Date:** 2026-12-02
- **Domain:** data
- **Tags:** SKILLS,DATA_MODEL,FOUNDRY
- **Decided by:** Jeramie Brown
- **Last Reviewed:** 2026-12-02
- **Next Review:** 2027-06-02

## Context

Characters learn skills from any Era during play, skills have specialties (Melee, Language, Craft), and players can create custom skills with GM approval (Player's Handbook, Chapters 5, 13 and 14). Foundry can store skills either as embedded Item documents or as a fixed object in the actor schema.

## Decision

Each trained or unlocked skill is an embedded `skill` item with a stable `key`. Skills an actor doesn't own are looked up by key in the system's Skills compendium, which supplies their attribute, Era and starred status for untrained use, Improvising and unlock costs.

## Alternatives considered

A fixed skill list in the actor schema. Simpler to code and to show on a sheet, but every new or custom skill would need a schema change and a world migration, and specialties would need their own structure.

## Consequences

New and custom skills need no code or migration. Sheets and the test pipeline must look skills up by key, and the Skills compendium becomes required content.

## Change log

- 2026-12-02: Accepted.
