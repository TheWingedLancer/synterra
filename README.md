# Synterra: Drifters of the Infinite Earths

A FoundryVTT game system for **Synterra**, a percentile, skill-based roleplaying game about Drifters thrown from Earth
to alternate Earth.

> **Status: 0.1.0, data model only.** This release defines the actor, item, journal page and chat message data, the
> rules engine and its tests. Sheets, compendium content and chat cards come next, so it isn't playable yet.

## Installation

Once released, install it in Foundry from **Game Systems → Install System** with this manifest URL:

```
https://github.com/TheWingedLancer/synterra/releases/latest/download/system.json
```

## Compatibility

| Foundry VTT            | Status        |
| ---------------------- | ------------- |
| Version 14 (14.370)    | Verified      |
| Version 13 and earlier | Not supported |

## Settings

| Setting           | Scope | What it does                                                      |
| ----------------- | ----- | ----------------------------------------------------------------- |
| Learning by doing | World | Turns on the optional rule from the Player's Handbook, Chapter 13 |

The active Earth and the world schema version are stored as hidden world settings.

## Development

```bash
npm install
npm run check          # lint, format check and unit tests
npm run packs:compile  # build compendium packs from packs/_source/
```

### Releasing

Raise `version` in `system.json`, add a matching `CHANGELOG.md` entry, and push to `main`. The Release workflow
runs the checks, compiles the packs and publishes `v<version>` with `system.json` and `synterra.zip`. Pushes that don't
change the version publish nothing.

- Architecture and data model: [docs/architecture.md](docs/architecture.md)
- Testing approach: [docs/testing.md](docs/testing.md)
- Decisions: [docs/adrs/](docs/adrs/)

## License

Code is released under the MIT License. The Synterra game text, setting and compendium content are copyright Jeramie
Brown, all rights reserved. See [LICENSE](LICENSE).
