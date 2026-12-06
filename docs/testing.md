# Testing

Synterra follows the team Testing Strategy: rules logic is pure and tested on Node, and anything that needs the
Foundry runtime is tested in a local world with Quench.

## Layers

| Layer               | Where                   | Runs                                                         | Covers                                                                                                                                        |
| ------------------- | ----------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit (Vitest)       | `tests/unit/`           | CI on every push to `main` and `dev`, and every pull request | Every function in `module/helpers/`, with fixed dice values; localization coverage for every choice, status and document type                 |
| In-Foundry (Quench) | `tests/quench/`         | Locally, before each release                                 | DataModel validation (valid data kept, invalid data rejected), derived data on real actors, Active Effect bonuses, migrations on a test world |
| Manual              | Release checklist below | Before each release                                          | Multi-client behavior: a GM client and at least one player client                                                                             |

DataModel validation runs in Quench rather than CI because Foundry's data classes can't load on a CI runner without a
licensed Foundry install (ADR-20261202-004).

## Running tests locally

```bash
npm install
npm test          # Vitest unit tests
npm run check     # lint, format check and unit tests, as CI runs them
```

Quench: run `npm run packs:compile` first so the Skills compendium exists, then install the Quench module in a local test world (never a live game world), enable it, and reload. The
system loads `tests/quench/index.js` automatically from a development checkout. Open the Quench window from the
scene controls and run "Synterra: data models".

## Critical paths

- The test pipeline: target number, DoS and DoF, criticals and fumbles, opposed tests and attacks.
- Damage: hit location, armor and AP, area attacks, Critical Wound severity.
- Derived statistics from attributes, items and Active Effects.
- XP costs and skill unlocks.
- Local Laws: casting modifiers, Null and Wild effects, Psychic Feedback.
- Schema migrations.

## Release checklist

1. `npm run check` passes.
2. Quench suite "Synterra: data models" passes in a local V14 world.
3. Manual multi-client cases (GM client plus a player client):
   - A player creates a character and edits attributes; derived values update on both clients.
   - A player's character takes damage applied by the GM; Bloodied and Down appear and clear on both clients.
   - A player can't open an Earth page the GM hasn't shared, so GM-only fields such as the Window stay hidden.
   - A player rolls a skill from the character sheet; the card shows on both clients, but the Anchor Point and
     damage buttons only on the player's (and the GM's).
   - Spending an Anchor Point updates the card and the actor's Anchor Points on both clients.
   - An NPC dragged from the Bestiary shows the stat block's numbers, and its attacks and skills roll.
   - A vehicle with a driver aboard rolls the driver's skill with Handling from the Drive button.
4. `CHANGELOG.md` records the version and any schema change.
