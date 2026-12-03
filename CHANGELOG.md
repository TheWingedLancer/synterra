# Changelog

## 0.1.0 (unreleased)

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
