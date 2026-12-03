// @ts-check
// Player characters (Player's Handbook, Chapter 3).

import { intField } from '../fields/common.js';
import LivingData from './living-data.js';
import { driftField, personFields, prepareManaReserve } from './person-fields.js';

const fields = foundry.data.fields;

/**
 * Data model for the `character` actor type.
 */
export default class CharacterData extends LivingData {
  /** @override */
  static defineSchema() {
    return {
      ...super.defineSchema(),
      ...personFields(),
      age: intField(24, { min: 0 }),
      signatureSkill: new fields.StringField({ required: true, nullable: true, blank: false, initial: null }),
      anchor: new fields.SchemaField({
        text: new fields.StringField({ required: true, blank: true }),
        points: new fields.SchemaField({ value: intField(2) }),
      }),
      fraying: new fields.SchemaField({
        roll: intField(null, { min: 1, max: 20, nullable: true }),
        story: new fields.HTMLField({ required: true, blank: true }),
      }),
      xp: new fields.SchemaField({ earned: intField(0), spent: intField(0) }),
      drift: driftField(),
      alternateSelves: new fields.SchemaField({ bonus: intField(0), totalDos: intField(0) }),
      companions: new fields.ArrayField(new fields.DocumentUUIDField({ type: 'Actor' })),
    };
  }

  /** @override */
  prepareDerivedData() {
    super.prepareDerivedData();
    this.anchor.points.max = this.anchorPointsMax;
    this.xp.available = this.xp.earned - this.xp.spent;
    prepareManaReserve(this, this.parent?.items ?? []);
  }
}
