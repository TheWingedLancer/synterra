// @ts-check
// Shared schema for everything that lives (or acts like it does): characters, NPCs and creatures.
// Derived values are computed by the pure functions in module/helpers/derived.js.

import { ATTRIBUTES, BODY_PLANS, HIT_LOCATIONS, SIZES } from '../../constants.js';
import {
  anchorPointsMax,
  armorByLocation,
  baseMove,
  carryLimit,
  damageBonus,
  encumbrance,
  expandCoverage,
  fatigueEffects,
  finalMove,
  healthMax,
  initiativeBonus,
  integrationLimit,
  isBloodied,
  isDown,
  moveMultiplier,
  psychicArmor,
  strainPenalty,
  strainThreshold,
  totalEnc,
} from '../../helpers/derived.js';
import { choiceField, intField, signedIntField } from '../fields/common.js';

const fields = foundry.data.fields;

/**
 * Base data model for living actors.
 */
export default class LivingData extends foundry.abstract.TypeDataModel {
  /** Field labels live in lang/en.json under SYNTERRA.Fields.FIELDS.<field>.label. */
  static LOCALIZATION_PREFIXES = ['SYNTERRA.Fields'];

  /** @override */
  static defineSchema() {
    const attribute = () =>
      new fields.SchemaField({
        initial: intField(30, { min: 0, nullable: true }),
        advances: intField(0, { min: 0, max: 10 }),
      });
    const speed = () => intField(null, { min: 0, nullable: true });
    return {
      attributes: new fields.SchemaField(Object.fromEntries(ATTRIBUTES.map((key) => [key, attribute()]))),
      health: new fields.SchemaField({ value: signedIntField(15) }),
      strain: new fields.SchemaField({ value: intField(0) }),
      fatigue: intField(0, { min: 0, max: 4 }),
      size: choiceField(SIZES, 'Size', 'medium'),
      bodyPlan: choiceField(BODY_PLANS, 'BodyPlan', 'humanoid'),
      movement: new fields.SchemaField({
        fly: speed(),
        swim: speed(),
        climb: speed(),
        burrow: speed(),
      }),
      notes: new fields.HTMLField({ required: true, blank: true }),
    };
  }

  /**
   * Movement mode for the Move multiplier. Creatures override this; people always move at 1 ×.
   *
   * @returns {'person' | 'animal' | 'fixed'} The mode.
   */
  get movementMode() {
    return 'person';
  }

  /**
   * Natural armor on every location. Creatures override this.
   *
   * @returns {{kinetic: number, ballistic: number, energy: number}} Natural armor.
   */
  get naturalArmor() {
    return { kinetic: 0, ballistic: 0, energy: 0 };
  }

  /**
   * Zeroes the bonus buckets that Active Effects add to before derived data is computed.
   *
   * @override
   */
  prepareBaseData() {
    const zeroes = (keys) => Object.fromEntries(keys.map((key) => [key, 0]));
    this.bonuses = {
      attributes: zeroes(ATTRIBUTES),
      skills: {},
      attributeSkills: zeroes(ATTRIBUTES),
      health: 0,
      initiative: 0,
      move: 0,
      anchorPoints: 0,
      carryMultiplier: 1,
      armor: { all: { kinetic: 0, ballistic: 0, energy: 0 } },
      resist: { poison: 0, disease: 0, fear: 0 },
    };
  }

  /** @override */
  prepareDerivedData() {
    this.#prepareAttributes();
    const attr = (key) => this.attributes[key].value ?? 0;
    const items = this.parent?.items ?? [];

    this.health.max = healthMax(attr('tou'), attr('str'), this.bonuses.health);
    this.damageBonus = damageBonus(attr('str'));
    this.initiative = initiativeBonus(attr('agi'), attr('per'), this.bonuses.initiative);

    const installed = items.filter((item) => item.type === 'cyberware' && item.system.installed);
    this.integration = {
      used: installed.reduce((sum, item) => sum + item.system.integration, 0),
      limit: integrationLimit(attr('tou')),
    };
    this.strain.permanent = this.integration.used;
    this.strain.threshold = strainThreshold(attr('wil'), attr('res'));

    const fatigue = fatigueEffects(this.fatigue);
    const multiplier = this.bonuses.carryMultiplier * (this.movementMode === 'animal' ? 2 : 1);
    const limit = Math.max(0, carryLimit(attr('str'), attr('tou'), multiplier) + fatigue.carryAdjust);
    const physical = items.filter((item) => item.system.isPhysical);
    const total = totalEnc(physical.map((item) => item.system.encumbranceEntry));
    const load = encumbrance(total, limit);
    this.carry = { limit, total, state: load.state };

    const move = baseMove(attr('agi'), moveMultiplier(this.movementMode, this.size), this.bonuses.move);
    this.movement.walk = this.movementMode === 'fixed' ? this.movement.walk : finalMove(move, load, fatigue);

    this.#prepareArmor(items, attr('wil'));

    this.bloodied = isBloodied(this.health.value, this.health.max);
    this.down = isDown(this.health.value);
    this.penalties = {
      strain: strainPenalty(this.strain.value, this.strain.permanent, this.strain.threshold),
      fatigue: fatigue.testPenalty,
      encumbranceAgility: load.agilityPenalty,
      encumbrancePhysical: load.physicalPenalty,
      bloodied: this.bloodied ? -10 : 0,
    };
    this.anchorPointsMax = anchorPointsMax(attr('wil'), this.bonuses.anchorPoints);

    this.#applyArmorPenalties(items);
    for (const item of items) item.system.prepareActorDerived?.(this);
  }

  /** Works out each attribute's current value: initial + advances + effect bonuses. */
  #prepareAttributes() {
    for (const key of ATTRIBUTES) {
      const attribute = this.attributes[key];
      attribute.value =
        attribute.initial === null ? null : attribute.initial + attribute.advances + this.bonuses.attributes[key];
    }
  }

  /**
   * Adds worn armor's skill penalties (chainmail's −10 Stealth, riot gear's −10 to Agility skills) to the skill
   * bonus buckets. A target is a skill key, or `attr:<attribute>` for every skill based on that attribute.
   *
   * @param {Iterable<any>} items - The actor's items.
   */
  #applyArmorPenalties(items) {
    const list = [...items];
    // Armor Drilled reduces every armor skill penalty by 10 each time it's taken.
    const drilled = list
      .filter((item) => item.type === 'facet' && item.system.key === 'armor-drilled')
      .reduce((sum, item) => sum + 10 * item.system.timesTaken, 0);
    for (const item of list) {
      if (item.type !== 'armor' || item.system.carried !== 'worn') continue;
      for (const { target, value: penalty } of item.system.skillPenalties) {
        const value = Math.min(0, penalty + drilled);
        if (target.startsWith('attr:')) {
          const key = target.slice(5);
          if (key in this.bonuses.attributeSkills) this.bonuses.attributeSkills[key] += value;
        } else {
          this.bonuses.skills[target] = (this.bonuses.skills[target] ?? 0) + value;
        }
      }
    }
  }

  /**
   * Works out armor by location from worn armor, natural armor and bonuses.
   *
   * @param {Iterable<any>} items - The actor's items.
   * @param {number} wil - Will, for Psychic armor.
   */
  #prepareArmor(items, wil) {
    const locations = HIT_LOCATIONS[this.bodyPlan].map(([, key]) => String(key));
    const worn = [...items]
      .filter((item) => item.type === 'armor' && item.system.carried === 'worn')
      .map((item) => ({ ...item.system.values, coverage: expandCoverage(item.system.coverage) }));
    this.armor = armorByLocation(locations, worn, this.naturalArmor, this.bonuses.armor.all);
    this.psychicArmor = psychicArmor(wil);
  }
}
