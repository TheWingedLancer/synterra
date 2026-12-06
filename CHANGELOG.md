# Changelog

## 0.8.0 (2026-12-05)

### Added

- NPC and creature sheet: a compact stat block with Stat block, Gear and Notes tabs. Click an attribute, skill,
  attack, spell or power to roll it. Creatures edit natural armor, listed Move and Fly, Swim, Climb and Burrow
  speeds, and show their traits; NPCs show role, Era, Threat, XP and Wants.
- Vehicle sheet: Structure, Speed and Handling (with damage applied), Era, Size, power, crew and critical hits.
  Drag a character or NPC onto it to put them aboard; the first one drives, and the Drive button rolls the
  driver's vehicle skill with Handling.
- Bestiary compendium: all 79 stat blocks from the Bestiary (35 people and 44 creatures), in chapter folders with
  People and Machines split by Era. Each comes with its skills, Facets, traits, attacks, weapons, armor, implants,
  spells and powers, built from the other compendiums, and its stat block's notes, gear, special abilities and
  behavior.
- Creature traits are items with their Bestiary rules text.

### Changed

- The character sheet now shares a base class with the NPC sheet. Nothing changes on the character sheet itself.

### Schema

- No change (schema version 1).

## 0.7.7 (2026-12-05)

### Fixed

- Synterra blue: the checkbox tick is a small vector image, so it stays bold, centered and sharp at any screen
  scale.

### Schema

- No change (schema version 1).

## 0.7.6 (2026-12-05)

### Fixed

- Synterra blue: checkbox ticks fill their box. The tick is now sized as a share of the box, and the theme's
  checkbox rules take priority over Foundry's own checkbox size and icon.

### Schema

- No change (schema version 1).

## 0.7.5 (2026-12-05)

### Fixed

- Synterra blue: the checkbox tick sits centered in its box.

### Schema

- No change (schema version 1).

## 0.7.4 (2026-12-05)

### Fixed

- Synterra blue: checkboxes and radio buttons are drawn as plain boxes with a crisp silver border and tick, so they
  no longer look blurry.

### Schema

- No change (schema version 1).

## 0.7.3 (2026-12-04)

### Fixed

- Synterra blue: the checkbox outline now follows the box exactly instead of sitting slightly off to one side.

### Schema

- No change (schema version 1).

## 0.7.2 (2026-12-04)

### Fixed

- Synterra blue: checkboxes and radio buttons (such as Link Actor Data in token settings) get a lighter box and a
  silver outline so they stand out from the blue.

### Schema

- No change (schema version 1).

## 0.7.1 (2026-12-04)

### Fixed

- Upbringings and Careers on the Notes tab can be deleted, and show whether each is an Upbringing or a Career (with
  the chosen Specialty for Military).

### Schema

- No change (schema version 1).

## 0.7.0 (2026-12-04)

### Added

- Facets compendium: all 28 Facets from Handbook Chapter 6, sorted alphabetically, each showing its prerequisite.
  Fixed bonuses apply automatically: Cool Head (+10 Composure), Danger Instinct (+10 Initiative), Deep Anchor (+1
  Anchor Point), Drift-Touched (+10 Drift Sense), Fleet (+2 yd Move), Hard to Kill (+5 Health) and Strong Back
  (double Carry Limit).
- Backgrounds compendium: the 12 Upbringings and 30 Careers from Handbook Chapter 4, in Iron, Signal and Lattice
  Era folders with Upbringings and Careers subfolders. Each Era's Military career lists its Specialties.
- Facet prerequisites can be either/or ("AGI 35 or Acrobatics +20", "any magic Tradition +15"), and the sheet's
  unmet-prerequisite warning understands them.
- Armor Drilled reduces every worn-armor skill penalty by 10 for each time it's taken.

### Schema

- Still schema version 1. Facet prerequisites gained an optional `group`; entries that share one are alternatives.

## 0.6.1 (2026-12-03)

### Changed

- The Toolkit is now two items: the Mechanics toolkit (for Mechanics) and the Electronics toolkit (for
  Electronics), each $150 and Enc 2.
- Every compendium is organized by Era: Skills, Weapons, and Armor and Gear have Universal or Any Era, Iron Era,
  Signal Era and Lattice Era folders (Armor and Gear splits each Era into Armor, Gear, Containers and Cyberware).
  Spells and Powers have no Era, so they keep their Tradition and Discipline folders.
- Items and folders in every compendium sort alphabetically.

### Schema

- No change (schema version 1).

## 0.6.0 (2026-12-03)

### Added

- Armor and Gear compendium, in four folders: 8 armors, 27 pieces of gear and 7 containers from Handbook Chapter 7,
  and the 17 implants from Chapter 17.
- Implants with fixed bonuses apply them automatically once installed: Muscle-weave (+10 STR), Reflex booster
  (+2 Initiative, +10 Dodge), Subdermal armor (+2 Kinetic and Ballistic everywhere), Synthetic organs (+10
  Endurance) and Toxin filter (+20 against poison and disease). Exo-Rigs add +20 STR while worn and powered.
- Worn armor's skill penalties now reduce skill ratings: chainmail −10 Stealth, plate −20 Stealth and −10
  Athletics, riot gear −10 to every Agility skill.
- Tools record the skill they're needed for (lockpicks for Lockcraft, the toolkit for Mechanics and so on), and
  kits with limited uses (healer's satchel, medical kit, nanomed injector) track them.

### Schema

- No change (schema version 1).

## 0.5.1 (2026-12-03)

### Fixed

- Area attacks (grenades, Inferno, Flashpoint and the rest) no longer add the attacker's DoS to damage, and their
  chat card reminds everyone caught how to react (Chapter 8).

### Schema

- No change (schema version 1).

## 0.5.0 (2026-12-03)

### Added

- Spells and Powers compendium: all 208 entries from Handbook Chapter 11 (96 spells across the five Traditions and
  Unbound, 112 powers across the six Disciplines and Open Mind), in a folder for each, in Chain and Tier order.
- Each entry has its Chain, Tier, difficulty, Strain and effect. Attack spells and powers (Firebolt, Lightning Lash,
  Thunderhead, Inferno, Tidal Surge, Bursting Glyph, Crush, Flick, Volley, Pyrokinesis, Flashpoint, Light Lance,
  Sonic Burst, Wither) roll damage from the chat card with the right defense: Dodge for missiles, Dive for lightning,
  beams and areas, none for Crush and Wither.
- Powers that act against someone's will record what resists them (WIL, STR or TOU).

### Schema

- No change (schema version 1).

## 0.4.1 (2026-12-03)

### Changed

- Synterra blue: chat messages use a lighter blue, and every field you can type in or pick from (Health, Strain,
  Anchor Points, Fatigue and the rest) has a lighter blue box so it stands out from the window. Locked fields stay
  plain.

### Schema

- No change (schema version 1).

## 0.4.0 (2026-12-03)

### Added

- Ammo column on the character sheet's weapon tables: choose which carried ammo a weapon uses, see rounds loaded, and
  reload with one click. Reloading an Aspect pistol with an elemental cell loads that cell's effect.
- Attacks use ammunition: loaded rounds for guns, crossbows and Aspect pistols, arrows straight from the quiver for
  bows. An empty weapon asks you to reload. Energy weapons on power packs aren't counted yet.
- Ammo items track rounds per unit and open the next unit when one runs out.
- Weapons pack: magazine sizes for the shotgun (5 shells), submachine gun and assault rifle (30) and sniper rifle (bolt
  action, 5). Firearm ammunition is now Magazines, Shotgun shells, and Powder and shot for the flintlock.

### Schema

- Still schema version 1. Weapons gained `ammo.itemId`, `ammo.kind` became a fixed list (`arrows`, `bolts`, `shells`,
  `powderAndShot`, `magazine`, `powerPack`, `elementalCell`), and gear gained `ammoKind`. Weapons from 0.3.0 convert
  their old ammo text automatically; ammo items from 0.3.0 should be dragged in again from the compendium.

## 0.3.0 (2026-12-03)

### Added

- Weapons compendium: all 30 weapons from Handbook Chapter 7, including the Aspect holdout, sidearm and hand cannon,
  plus arrows, crossbow bolts, firearm ammunition, power packs and the five elemental cell types.
- Weapon properties have labels on the item sheet, with two new ones: Damage Bonus applies (the longbow adds the
  wielder's Damage Bonus) and Area attack.

### Schema

- No change (schema version 1).

## 0.2.1 (2026-12-03)

### Added

- Synterra blue interface colors: Foundry's windows, sidebar, chat and controls in medium blue with silver text. On
  by default; each player can switch back under Configure Settings → Synterra → Interface colors.

### Schema

- No change (schema version 1).

## 0.2.0 (2026-12-03)

First playable sheets and tests rolled to chat.

### Added

- Character sheet with Main, Skills, Gear, Abilities, Drift and Notes tabs. Click an attribute, skill, weapon, spell or
  power to roll it.
- One item sheet for all fourteen item types, with a description editor, a Details tab built from the item's
  schema, and an Effects tab for the Active Effects the item grants.
- Tests post a chat card with the roll, target, DoS or DoF, and every modifier. A dialog asks for the difficulty and
  any situational modifier first.
- Strain, Fatigue, Bloodied, Burdened and Overloaded apply to tests automatically.
- Skills you don't have roll untrained at half the attribute (same Era, unstarred) or improvised at INT −40 (−20 with
  Jack of All Worlds). Starred skills can't be used untrained.
- Anchor Points can be spent from the card: Flip, Reroll or +1 DoS.
- Attack cards have a Roll damage button. Spells and powers charge Strain and Mana Reserve, apply the active Earth's
  Local Laws, and flag Backlash and Psychic Feedback.
- Labels for every data field in `lang/en.json`.

### Schema

- Still schema version 1. The `test` chat message type gained `label`, `attribute`, `mode`, `rating` and `cast`, and
  `anchorSpent` became the list `anchorUses`. No test messages existed before this version, so nothing migrates.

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
