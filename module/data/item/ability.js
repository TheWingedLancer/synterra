// @ts-check
// Spells and psionic powers (Player's Handbook, Chapters 9-11).

import { DAMAGE_TYPES } from '../../constants.js';
import { tierRequirement } from '../../helpers/magic.js';
import { choiceField, intField, signedIntField } from '../fields/common.js';
import ItemData from './base-item.js';

const fields = foundry.data.fields;

/**
 * Shared schema for spells and powers: Chain, Tier, difficulty, Strain and attack details.
 */
class AbilityData extends ItemData {
  /** @override */
  static defineSchema() {
    return {
      ...super.defineSchema(),
      chain: new fields.StringField({ required: true, blank: true }),
      tier: intField(1, { min: 1, max: 4 }),
      difficulty: signedIntField(0),
      strain: intField(1),
      usage: choiceField(['action', 'reaction'], 'Usage', 'action'),
      range: new fields.StringField({ required: true, blank: true }),
      duration: new fields.StringField({ required: true, blank: true }),
      element: new fields.StringField({ required: true, blank: true }),
      attack: new fields.SchemaField({
        mode: choiceField(['none', 'single', 'area'], 'AttackMode', 'none'),
        defense: choiceField(['dodge', 'dive', 'none'], 'Defense', 'dodge'),
        damage: new fields.StringField({ required: true, blank: true }),
        damageType: choiceField(DAMAGE_TYPES, 'DamageType', 'energy'),
        ap: intField(0),
        armorFactor: new fields.NumberField({ required: true, min: 0, max: 1, initial: 1 }),
        rider: new fields.StringField({ required: true, blank: true }),
        riderMinDos: intField(0),
      }),
    };
  }

  /** @override */
  prepareDerivedData() {
    const requirement = tierRequirement(this.tier);
    this.minTraining = requirement.minTraining;
    this.xpCost = requirement.xp;
  }
}

/**
 * Data model for the `spell` item type. `tradition` is a Tradition skill key, or 'unbound' for spells any caster
 * can cast with any Tradition.
 */
export class SpellData extends AbilityData {
  /** @override */
  static defineSchema() {
    return {
      ...super.defineSchema(),
      tradition: new fields.StringField({ required: true, blank: true }),
    };
  }

  /**
   * Whether any Tradition can cast it.
   *
   * @returns {boolean} True for Unbound spells.
   */
  get shared() {
    return this.tradition === 'unbound';
  }
}

/**
 * Data model for the `power` item type. `discipline` is a Discipline skill key, or 'open-mind' for powers any psion
 * can use with any Discipline.
 */
export class PowerData extends AbilityData {
  /** @override */
  static defineSchema() {
    return {
      ...super.defineSchema(),
      discipline: new fields.StringField({ required: true, blank: true }),
      resistedBy: new fields.StringField({ required: true, blank: true }),
    };
  }

  /**
   * Whether any Discipline can use it.
   *
   * @returns {boolean} True for Open Mind powers.
   */
  get shared() {
    return this.discipline === 'open-mind';
  }
}
