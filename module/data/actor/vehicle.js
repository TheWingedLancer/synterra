// @ts-check
// Vehicles (Player's Handbook, Chapter 16).

import { ITEM_ERAS, SIZES, VEHICLE_POWER } from '../../constants.js';
import { vehicleState } from '../../helpers/combat.js';
import { choiceField, intField, priceField, signedIntField } from '../fields/common.js';

const fields = foundry.data.fields;

/**
 * Data model for the `vehicle` actor type.
 */
export default class VehicleData extends foundry.abstract.TypeDataModel {
  /** Field labels live in lang/en.json under SYNTERRA.Fields.FIELDS.<field>.label. */
  static LOCALIZATION_PREFIXES = ['SYNTERRA.Fields'];

  /** @override */
  static defineSchema() {
    return {
      era: choiceField(ITEM_ERAS, 'Era', 'signal'),
      skill: new fields.StringField({ required: true, blank: true, initial: 'drive' }),
      speed: new fields.SchemaField({ base: intField(3, { min: 1, max: 9 }) }),
      handling: new fields.SchemaField({ base: signedIntField(0) }),
      structure: new fields.SchemaField({ value: signedIntField(40), max: intField(40, { min: 1 }) }),
      armor: intField(0),
      size: choiceField(SIZES, 'Size', 'large'),
      crew: intField(1),
      passengers: intField(0),
      remote: new fields.BooleanField({ initial: false }),
      power: choiceField(VEHICLE_POWER, 'VehiclePower', 'fuel'),
      needsNetwork: new fields.BooleanField({ initial: false }),
      hits: new fields.SchemaField({ propulsion: intField(0), controls: intField(0) }),
      failedSystems: new fields.ArrayField(new fields.StringField({ required: true, blank: false })),
      burning: new fields.BooleanField({ initial: false }),
      occupants: new fields.ArrayField(
        new fields.SchemaField({
          uuid: new fields.DocumentUUIDField({ type: 'Actor' }),
          role: choiceField(['driver', 'crew', 'passenger'], 'OccupantRole', 'passenger'),
        }),
      ),
      price: priceField(),
      notes: new fields.HTMLField({ required: true, blank: true }),
    };
  }

  /** @override */
  prepareDerivedData() {
    this.state = vehicleState(this.structure.value, this.structure.max);
    const damaged = this.state !== 'intact';
    const stopped = this.state === 'disabled' || this.state === 'destroyed';
    this.speed.value = stopped ? 0 : Math.max(0, this.speed.base - this.hits.propulsion - (damaged ? 1 : 0));
    this.handling.value = this.handling.base - 10 * this.hits.controls - (damaged ? 10 : 0);
  }
}
