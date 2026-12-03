# ADR-20261202-005: Earths are journal pages

- **Status:** Accepted
- **Date:** 2026-12-02
- **Domain:** data
- **Tags:** EARTH,DRIFT,DATA_MODEL,FOUNDRY
- **Decided by:** Jeramie Brown
- **Last Reviewed:** 2026-12-02
- **Next Review:** 2027-06-02

## Context

Each Earth has Eras, Local Laws, infrastructure, the Window and Echo modifiers that tests read (Player's Handbook, Chapters 9 and 12). GMs also prepare written notes for each Earth.

## Decision

Each Earth is a journal page of type `earth`. A world setting, `synterra.activeEarth`, points at the page for the Earth the group is on. Pages are GM-owned; players see only what they have learned (`known`).

## Alternatives considered

A custom actor type. It would get a token and a sheet for free, but Earths aren't things placed on a map, and GMs would keep their notes elsewhere.

## Consequences

Earth data and GM notes live together. The system needs a journal page sheet for `earth` and a player-facing Drift panel.

## Change log

- 2026-12-02: Accepted.
