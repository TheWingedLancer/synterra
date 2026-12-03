// @ts-check
// Upbringings and Careers (Player's Handbook, Chapter 4).

import { ERAS } from '../../constants.js';
import { choiceField, intField, skillKeyList } from '../fields/common.js';
import ItemData from './base-item.js';

const fields = foundry.data.fields;

/**
 * Data model for the `upbringing` item type: four skills at +5, free.
 */
export class UpbringingData extends ItemData {
  /** @override */
  static defineSchema() {
    return {
      ...super.defineSchema(),
      era: choiceField(ERAS, 'Era', 'signal'),
      skills: skillKeyList(),
    };
  }
}

/**
 * Data model for the `career` item type: six skills at +10 per Term. Military Careers add +10 Martial Arts per Term
 * and take their six skills from the chosen Specialty.
 */
export class CareerData extends ItemData {
  /** @override */
  static defineSchema() {
    return {
      ...super.defineSchema(),
      era: choiceField(ERAS, 'Era', 'signal'),
      military: new fields.BooleanField({ initial: false }),
      skills: skillKeyList(),
      specialties: new fields.ArrayField(
        new fields.SchemaField({
          name: new fields.StringField({ required: true, blank: false }),
          skills: skillKeyList(),
        }),
      ),
      specialty: new fields.StringField({ required: true, blank: true }),
      terms: intField(1, { min: 1, max: 4 }),
    };
  }
}
