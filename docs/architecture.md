# Architecture

Synterra stores four actor types, fourteen item types, one journal page type and one chat message type, all defined
with `TypeDataModel` classes. The rules engine is a set of pure functions in `module/helpers/` that take plain numbers
and return plain results, so it runs and is tested on Node with no Foundry runtime.

- **Foundry:** minimum 14, verified 14.370. System ID `synterra`.
- **Language:** JavaScript (ES2022 modules) with JSDoc and `// @ts-check`; no compile step (ADR-20261202-003).
- **Units:** yards, feet, miles and pounds.

## Document and data-model relationships

```mermaid
flowchart LR
  subgraph Actors
    CH[character]
    NPC[npc]
    CR[creature]
    VE[vehicle]
  end
  subgraph Items
    direction TB
    AB["Abilities: skill, facet, trait, spell, power"]
    PH["Physical: weapon, armor, gear, container, cyberware"]
    BG["Background: upbringing, career"]
    ST["State: injury, affliction"]
  end
  EA[earth journal page]
  TM[test chat message]
  AE[Active Effects and status conditions]
  CH --> AB & PH & BG & ST
  NPC --> AB & PH & ST
  CR --> AB & PH & ST
  VE --> PH
  VE -. occupants .-> CH & NPC & CR
  CH -. companions .-> CR
  AB & PH --> AE
  AE --> CH & NPC & CR
  EA -. Local Laws read by tests .-> TM
  CH & NPC & CR -. roll .-> TM
```

Class inheritance:

```mermaid
classDiagram
  TypeDataModel <|-- LivingData
  LivingData <|-- CharacterData
  LivingData <|-- NpcData
  LivingData <|-- CreatureData
  TypeDataModel <|-- VehicleData
  TypeDataModel <|-- ItemData
  ItemData <|-- SkillData
  ItemData <|-- FacetData
  ItemData <|-- TraitData
  ItemData <|-- AbilityData
  AbilityData <|-- SpellData
  AbilityData <|-- PowerData
  ItemData <|-- PhysicalData
  PhysicalData <|-- WeaponData
  PhysicalData <|-- ArmorData
  PhysicalData <|-- GearData
  PhysicalData <|-- ContainerData
  PhysicalData <|-- CyberwareData
  ItemData <|-- UpbringingData
  ItemData <|-- CareerData
  ItemData <|-- InjuryData
  ItemData <|-- AfflictionData
  TypeDataModel <|-- EarthData
  TypeDataModel <|-- TestMessageData
```

## Data preparation order

Foundry prepares an actor in this order, and the models rely on it:

1. `LivingData.prepareBaseData()` zeroes `system.bonuses`.
2. Embedded items prepare, then Active Effects apply. Item effects add to `system.bonuses.*`; effects on physical
   items apply only while worn or equipped and powered, and cyberware effects only while installed
   (`SynterraActiveEffect.isSuppressed`). In V14, effect changes live in `ActiveEffect#system.changes` with a string
   `type` (`add`, `multiply`, ...).
3. `LivingData.prepareDerivedData()` computes attributes, Health, Damage Bonus, Initiative, Integration, Strain,
   encumbrance, Move, armor by location, penalties and Anchor Points through `module/helpers/derived.js`, then calls
   each item's `prepareActorDerived(actorSystem)` (skill ratings, Facet prerequisites, container use).

## Actor schemas

### Shared by character, npc and creature (`LivingData`)

| Path                                         | Stored or derived                      | Rule                                                                                                                   |
| -------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `attributes.<key>.initial`, `.advances`      | Stored                                 | Keys `str agi tou per int wil pre res`. `initial: null` = none (a machine's WIL). Advances 0–10                        |
| `attributes.<key>.value`                     | Derived                                | initial + advances + `bonuses.attributes.<key>`                                                                        |
| `health.value` / `health.max`                | Stored / derived                       | Max = TOU ÷ 2 + STR ÷ 10 + `bonuses.health`                                                                            |
| `damageBonus`, `initiative`                  | Derived                                | STR tens − 2 (min 0); AGI ÷ 10 + PER ÷ 10 + bonus. Combat rolls `1d10 + @initiative`                                   |
| `movement.walk`                              | Derived (stored for `fixed` creatures) | (AGI ÷ 10 + 4) × mode multiplier + bonus, then encumbrance and Fatigue                                                 |
| `movement.fly`, `.swim`, `.climb`, `.burrow` | Stored, nullable                       | Only where they apply                                                                                                  |
| `strain.value` / `.permanent` / `.threshold` | Stored / derived / derived             | Permanent = installed Integration; threshold = (WIL + RES) ÷ 10                                                        |
| `fatigue`                                    | Stored                                 | 0–4                                                                                                                    |
| `size`, `bodyPlan`                           | Stored                                 | Size scale; body plan picks the hit-location table                                                                     |
| `carry.limit`, `.total`, `.state`            | Derived                                | (STR + TOU) ÷ 5 × multiplier, Fatigue adjustment; Chapter 7 states                                                     |
| `armor.<location>`                           | Derived                                | Best worn piece per type + natural armor + `bonuses.armor.all`                                                         |
| `bonuses.attributeSkills.<attr>`             | Derived                                | Worn armor's `attr:<attr>` skill penalties (riot gear's −10 to Agility skills), added to every skill on that attribute |
| `psychicArmor`                               | Derived                                | WIL ÷ 10                                                                                                               |
| `integration.used`, `.limit`                 | Derived                                | Installed cyberware; TOU ÷ 10                                                                                          |
| `bloodied`, `down`                           | Derived                                | Drive the automatic statuses                                                                                           |
| `penalties.*`                                | Derived                                | `strain`, `fatigue`, `encumbranceAgility`, `encumbrancePhysical`, `bloodied`                                           |
| `anchorPointsMax`                            | Derived                                | WIL ÷ 10, min 2, + bonus                                                                                               |
| `notes`                                      | Stored                                 | Rich text                                                                                                              |

### character

`origin.earth`, `origin.era`, `age`, `signatureSkill` (skill item id), `anchor.text`, `anchor.points.value` (max
derived), `fraying.roll`, `fraying.story`, `xp.earned`, `xp.spent` (`xp.available` derived), `money.marks` (steps of
0.25), `money.dollars` (0.01), `money.credits`, `manaReserve.value` (`max` and `forms` derived from Mana Vessel
Facets), `drift.currentEarth` (earth page UUID), `drift.echoes[]` (`type`, `earth`, `note`, `claimed`),
`drift.echoLocked`, `drift.stranded`, `alternateSelves.bonus`, `alternateSelves.totalDos` (Familiarity),
`companions[]` (actor UUIDs), `biography`.

### npc

`origin`, `money`, `manaReserve`, `biography` as for characters, plus `role`, `threat` (minor, seasoned, veteran,
elite, legendary), `xpBudget` (default from `NpcData.xpForThreat`), `wants`, `frayed`, and the `drift` fields for
Frayed NPCs.

### creature

`kind`, `threat`, `behavior`, `movement.mode` (`person`, `animal`, `fixed`), `movement.walk` (fixed mode only),
`natural` (natural armor on every location), `mount.speed`, `mount.handling`. `swarm`, `machine` and `sapient` derive
from traits.

### vehicle

`era`, `skill`, `speed.base`, `handling.base`, `structure.value`, `structure.max`, `armor`, `size`, `crew`,
`passengers`, `remote`, `power` (`animal`, `fuel`, `cell`, `none`), `needsNetwork`, `hits.propulsion`,
`hits.controls`, `failedSystems[]`, `burning`, `occupants[]` (`uuid`, `role`), `price`, `notes`. Derived: `state`
(intact, damaged, disabled, destroyed), `speed.value`, `handling.value`.

## Item schemas

Every item has `key` (kebab-case, filled from the name on creation) and `description`. Physical items
(`PhysicalData`) add `era`, `enc`, `quantity`, `price.marks`, `price.dollars`, `price.credits`, `restricted`,
`carried` (`worn`, `equipped`, `carried`, `stored`), `containerId`, `power.type`, `power.charge`.

| Type         | Fields                                                                                                                                                                                                                                                          |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `skill`      | `category`, `era`, `attribute`, `starred`, `specialty`, `training` (0–70), `adaptedSessions` (0–3), `learningTick`. Derived `rating`, `untrainedRating`, `isSignature`                                                                                          |
| `facet`      | `prerequisites[]` (`type`, `key`, `min`), `timesTaken`, `maxTimes`, `choice`. Derived `prerequisitesMet`                                                                                                                                                        |
| `trait`      | `value`, `detail`                                                                                                                                                                                                                                               |
| `spell`      | `tradition` (`unbound` for shared spells), `chain`, `tier`, `difficulty`, `strain`, `usage`, `range`, `duration`, `element`, `attack` (`mode`, `defense`, `damage`, `damageType`, `ap`, `armorFactor`, `rider`, `riderMinDos`). Derived `minTraining`, `xpCost` |
| `power`      | As `spell`, with `discipline` (`open-mind` for shared powers) and `resistedBy`                                                                                                                                                                                  |
| `weapon`     | `skill`, `damage`, `damageType`, `ap`, `range.short`, `range.long`, `reach`, `hands`, `natural`, `ammo` (`kind`, `capacity`, `loaded`, `perShot`, `reloadActions`), `loadedCell`, `resistPenalty`, `properties`                                                 |
| `armor`      | `class`, `coverage[]` (`head`, `arms`, `torso`, `legs`, `all`), `values` (`kinetic`, `ballistic`, `energy`), `encUnpowered`, `skillPenalties[]`, `requiresSkill`, `barding`                                                                                     |
| `gear`       | `uses.value`, `uses.max`, `toolFor.skill`, `toolFor.penaltyWithout`, `cellType`                                                                                                                                                                                 |
| `container`  | `capacity`, `accepts`, `mountedOnly`. Derived `used`                                                                                                                                                                                                            |
| `cyberware`  | `integration` (1–3), `implantPower` (`bio`, `cell`, `network`), `location`, `installed`, `recoveringUntil`                                                                                                                                                      |
| `upbringing` | `era`, `skills[]`                                                                                                                                                                                                                                               |
| `career`     | `era`, `military`, `skills[]`, `specialties[]`, `specialty`, `terms`                                                                                                                                                                                            |
| `injury`     | `location`, `severity`, `bleeding`, `treated`, `healed`. Derived `healEra`                                                                                                                                                                                      |
| `affliction` | `kind`, `rating`, `onset`, `streak`, `symptom`. Derived `recovered`                                                                                                                                                                                             |

Skills the actor doesn't own are looked up by key in the Skills compendium (`synterra.skills`, 80 skills) with `actor.resolveSkill(key)` (ADR-20261202-001).

## Compendium packs

Pack source is YAML under `packs/_source/<pack>/`, one file per document named after its `key`. Document ids are fixed 16-character strings derived from the key, so they never change between builds. Items in the Skills, Weapons and Armor and Gear packs are filed in Era folders, and every pack sorts alphabetically; `tests/unit/pack-folders.test.js` checks both. `npm run packs:compile` builds the LevelDB packs into `packs/<pack>/`, which git ignores.

| Pack            | Type | Contents                                                                                                                                               |
| --------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `skills`        | Item | Every Universal and Era skill from the Player's Handbook, Chapter 5, plus Natural Weapons, the five Traditions and six Disciplines                     |
| `armor-gear`    | Item | Chapter 7 armor, gear and containers, and the Chapter 17 implants, in four folders. Implants and Exo-Rigs carry Active Effects for their fixed bonuses |
| `spells-powers` | Item | All 208 spells and powers from Handbook Chapter 11, in a folder per Tradition and Discipline, in Chain and Tier order                                  |
| `weapons`       | Item | The Chapter 7 weapon table and Aspect pistols (`weapon`), plus ammunition units, power packs and the five elemental cells (`gear`)                     |

## Earths and the Drift

`earth` journal pages (ADR-20261202-005) hold `eras` (a set), `mana`, `psiField`, `infrastructure.powerGrid`,
`.network`, `.fuel`, `divergence`, `strangest`, `window.opensAt` (world time), `window.delayUses`,
`echo.historySimilar`, `.records`, `.driftMarked`, `alternates[]`, `known.mana`, `known.psiField`, `known.window` and
`gmNotes`. The world setting `synterra.activeEarth` holds the current page's UUID. `EarthData.tellStage(worldTime)`
derives the current Tell.

## Conditions and Active Effects

`CONFIG.statusEffects` is replaced with Synterra's conditions: prone, stunned, bleeding, blinded, deafened,
unconscious, down, bloodied, breathless, burning, drenched, restrained, chilled, corroding and swallowed. Down and
Bloodied are set and cleared from Health by `SynterraActor._onUpdate` and hidden from the token HUD.

Effect change keys target `system.bonuses`: `attributes.<key>`, `skills.<key>`, `health`, `initiative`, `move`,
`anchorPoints`, `carryMultiplier` (multiply), `armor.all.<type>`, `resist.<poison|disease|fear>`. Behavior Facets
are checked with `actor.hasAbility(key)`.

## The test pipeline

```mermaid
flowchart TD
  A[Sheet or macro starts a test] --> B["Gather: rating, difficulty, modifiers"]
  B --> C["targetNumber(): clamp 05-95, apply over-100 rule"]
  C --> D[Foundry rolls d100]
  D --> E["evaluateRoll(): DoS or DoF, critical, fumble"]
  E --> F{Anchor Point spent?}
  F -- Flip, Reroll or +1 DoS --> E
  F -- no --> G["Chat card: ChatMessage type 'test'"]
  G --> H{Opposed or attack?}
  H -- defender reacts --> I["resolveOpposed() / resolveAttack(): net DoS"]
  I --> J["hitLocation() and damage() or areaDamage()"]
  J --> K["Apply: Health, injuries, conditions"]
  H -- no --> L[Done]
```

| Module                   | Functions                                                                                                                                                                                                                                                                                                                                                |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `helpers/tests.js`       | `targetNumber`, `evaluateRoll`, `flipRoll`, `addDos`, `resolveOpposed`, `resolveAttack`, `addToExtended`, `untrainedRating`, `standingModifiers`, `skillUse`                                                                                                                                                                                             |
| `helpers/derived.js`     | `healthMax`, `damageBonus`, `initiativeBonus`, `moveMultiplier`, `baseMove`, `finalMove`, `strainThreshold`, `strainPenalty`, `anchorPointsMax`, `carryLimit`, `totalEnc`, `encumbrance`, `fatigueEffects`, `isBloodied`, `isDown`, `manaReserveMax`, `integrationLimit`, `integrationInterference`, `expandCoverage`, `armorByLocation`, `psychicArmor` |
| `helpers/combat.js`      | `reverseDigits`, `hitLocation`, `vehicleHitLocation`, `damage`, `areaDamage`, `criticalWoundSeverity`, `sizeToHit`, `outnumberedPenalty`, `vehicleState`                                                                                                                                                                                                 |
| `helpers/magic.js`       | `castingModifiers`, `wildManaBacklash`, `backlash`, `psychicFeedbackDice`, `triggersFeedback`, `feedbackCanTeach`, `tierRequirement`, `freeStartingAbilities`                                                                                                                                                                                            |
| `helpers/advancement.js` | `costOfNextPoint`, `trainingCost`, `unlockCost`, `attributeAdvanceCost`, `learningByDoing`                                                                                                                                                                                                                                                               |
| `helpers/drift.js`       | `tellStage`, `echoChance`, `echoLockModifier`, `familiarityNeedsTest`, `updateFamiliarity`                                                                                                                                                                                                                                                               |

All of them are available to macros as `game.synterra.rules.<module>.<function>`.

### From the sheet to chat

`helpers/roll-test.js` is the only rules code that touches Foundry. It runs the first half of the flowchart above:

1. The actor works out what is being tested. `rollAttribute`, `rollSkill`, `rollWeapon` and `castAbility` on
   `SynterraActor` pick the rating (`skillUse` decides between trained, untrained at half the attribute, and
   improvised at INT −40), the defense a weapon's attack calls for, and casting costs from the active Earth's Local
   Laws.
2. `rollTest(actor, request)` asks for the difficulty and a situational modifier, adds `standingModifiers` (Strain,
   Fatigue, Bloodied, Burdened, Overloaded), rolls d100 and posts a `test` chat message. Everything the card shows is
   saved in the message's `system` data, so it can be rebuilt after an Anchor Point is spent.
3. The card's Anchor Point buttons (owners only) apply Flip, Reroll or +1 DoS, take the point from the actor and
   re-render the card. The damage button rolls the weapon's damage plus DoS plus the Damage Bonus.

Reactions, hit location and applying damage are still done by hand at the table; they come with the combat tracker
work.

### Sheets

| Sheet                       | Types             | Notes                                                                                                     |
| --------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------- |
| `sheets/character-sheet.js` | `character`       | Tabs: Main, Skills, Gear, Abilities, Drift, Notes. Item rows edit fields in place with `data-item-field`. |
| `sheets/item-sheet.js`      | all 14 item types | The Details tab is generated from the item's schema; a new field shows up once it has a label.            |

| `sheets/actor-sheet.js` | (base class) | Shared by the character and NPC sheets: rolls, weapon rows, skill groups, inline item edits. |
| `sheets/npc-sheet.js` | `npc`, `creature` | A compact stat block (Stat block, Gear, Notes tabs). Creatures edit natural armor and listed Move. |
| `sheets/vehicle-sheet.js` | `vehicle` | Structure, Speed, Handling, occupants (drag an actor on), and a Drive button for the driver's skill. | Field labels live in
`lang/en.json` under `SYNTERRA.Fields.FIELDS.<path>.label`, which every model reads through
`LOCALIZATION_PREFIXES`.

## Migrations

The world setting `synterra.schemaVersion` records the data version (`SCHEMA_VERSION` in `module/constants.js`).
Field-level changes use each model's `migrateData()`; world-wide changes go in `module/migrations/` and run once on the
active GM's client. Each migration gets a `CHANGELOG.md` entry and a fixture test under `tests/fixtures/`.
