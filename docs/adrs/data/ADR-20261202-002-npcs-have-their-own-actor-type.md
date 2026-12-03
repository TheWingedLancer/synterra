# ADR-20261202-002: NPCs have their own actor type

- **Status:** Accepted
- **Date:** 2026-12-02
- **Domain:** data
- **Tags:** NPC,DATA_MODEL,FOUNDRY
- **Decided by:** Jeramie Brown
- **Last Reviewed:** 2026-12-02
- **Next Review:** 2027-06-02

## Context

NPCs are built with the same rules as player characters (Game Master's Guide, Chapter 12) but carry fields players never use: threat, XP budget and Wants. Rival Drifters also need the Drift fields.

## Decision

Add an `npc` actor type. It shares `LivingData` with `character` and `creature`, and adds `role`, `threat`, `xpBudget`, `wants`, `frayed` and the Drift fields.

## Alternatives considered

One `character` type with an NPC switch. One sheet to maintain, but every player character would carry unused NPC fields, and the sheet would need conditional sections.

## Consequences

Two sheets to maintain, sharing partials. Player sheets stay uncluttered, and NPC-only automation (threat defaults) has a clear home.

## Change log

- 2026-12-02: Accepted.
