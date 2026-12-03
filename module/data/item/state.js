// @ts-check
// Critical Wounds, diseases, poisons and radiation (Player's Handbook, Chapters 8 and 15).

import { ERAS, WOUND_SEVERITIES } from '../../constants.js';
import { choiceField, intField, signedIntField } from '../fields/common.js';
import ItemData from './base-item.js';

const fields = foundry.data.fields;

/** Medicine Era needed to fully heal each severity (Chapter 8). Mortal wounds kill or are cheated. */
const HEAL_ERA = Object.freeze({
  minor: 'iron',
  serious: 'iron',
  grave: 'signal',
  maiming: 'lattice',
  mortal: 'lattice',
});

/**
 * Data model for the `injury` item type: one Critical Wound.
 */
export class InjuryData extends ItemData {
  /** @override */
  static defineSchema() {
    return {
      ...super.defineSchema(),
      location: new fields.StringField({ required: true, blank: true }),
      severity: choiceField(WOUND_SEVERITIES, 'Severity', 'minor'),
      bleeding: intField(0),
      treated: new fields.BooleanField({ initial: false }),
      healed: new fields.BooleanField({ initial: false }),
    };
  }

  /** @override */
  prepareDerivedData() {
    this.healEra = HEAL_ERA[this.severity] ?? ERAS[0];
  }
}

/**
 * Data model for the `affliction` item type: a disease, poison or radiation exposure.
 */
export class AfflictionData extends ItemData {
  /** @override */
  static defineSchema() {
    return {
      ...super.defineSchema(),
      kind: choiceField(['disease', 'poison', 'radiation'], 'AfflictionKind', 'disease'),
      rating: signedIntField(0),
      onset: new fields.StringField({ required: true, blank: true }),
      streak: intField(0, { min: 0, max: 3 }),
      symptom: new fields.StringField({ required: true, blank: true }),
    };
  }

  /** @override */
  prepareDerivedData() {
    this.recovered = this.kind === 'disease' && this.streak >= 3;
  }
}
