# Changelog

## 0.1.1 (2026-12-03)

### Fixed

- Bloodied and Down could stick, or appear twice, when Health changed several times in quick succession. Status
  syncs now run one at a time, and any duplicate or stale copy is removed on the next Health change.

### Schema

- No change (schema version 1).

## 0.1.0 (2026-12-03)

First version: the data model and rules engine. Schema version 1.

### Added

- Actor types `character`, `npc`, `creature` and `vehicle`, built on `TypeDataModel` classes.
- Item types `skill`, `facet`, `trait`, `spell`, `power`, `weapon`, `armor`, `gear`, `container`, `cyberware`,
  `upbringing`, `career`, `injury` and `affliction`.
- Journal page type `earth` and the `synterra.activeEarth` world setting.
- Chat message type `test` for saved test results.
- Synterra's status conditions, with Bloodied and Down set automatically from Health.
- Pure rules helpers for tests, derived statistics, combat, magic and psionics, advancement and the Drift, exposed as
  `game.synterra.rules`.
- Skills compendium: all 80 skills, Traditions and Disciplines, compiled from YAML source in `packs/_source/skills/`.
- `actor.resolveSkill(key)`, which finds a skill on the actor or in the Skills compendium.
- Vitest unit tests for every rules helper, and a Quench suite for DataModel validation, derived data and Active
  Effects.

### Schema

- Schema version 1. No migration needed.
