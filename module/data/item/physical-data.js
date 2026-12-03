// @ts-check
// Shared fields for things a character carries: Era, Enc, price, where it's carried, and power.

import { ITEM_CARRIED_STATES, ITEM_ERAS, POWER_TYPES } from '../../constants.js';
import { choiceField, intField, priceField } from '../fields/common.js';
import ItemData from './base-item.js';

const fields = foundry.data.fields;

/**
 * Base class for weapons, armor, gear, containers and cyberware.
 */
export default class PhysicalData extends ItemData {
  /** @override */
  static defineSchema() {
    return {
      ...super.defineSchema(),
      era: choiceField(ITEM_ERAS, 'Era', 'any'),
      enc: intField(1),
      quantity: intField(1),
      price: priceField(),
      restricted: new fields.BooleanField({ initial: false }),
      carried: choiceField(ITEM_CARRIED_STATES, 'Carried', 'carried'),
      containerId: new fields.StringField({ required: true, nullable: true, blank: false, initial: null }),
      power: new fields.SchemaField({
        type: choiceField(POWER_TYPES, 'PowerType', 'none'),
        charge: intField(null, { min: 0, nullable: true }),
      }),
    };
  }

  /** @override */
  get isPhysical() {
    return true;
  }

  /**
   * Whether the item has the power it needs. Gear with no power requirement always works; network gear also needs
   * an Earth with a network, which the test pipeline checks against the active Earth.
   *
   * @returns {boolean} True when powered.
   */
  get powered() {
    return this.power.type === 'none' || this.power.charge === null || this.power.charge > 0;
  }

  /**
   * The Enc this item adds when worn or carried, for the actor's encumbrance total.
   *
   * @returns {{type: string, enc: number, quantity: number, carried: string, containerId: string | null}} Entry.
   */
  get encumbranceEntry() {
    return {
      type: this.parent?.type ?? 'gear',
      enc: this.enc,
      quantity: this.quantity,
      carried: this.carried,
      containerId: this.containerId,
    };
  }
}
