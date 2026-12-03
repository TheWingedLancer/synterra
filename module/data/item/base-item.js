// @ts-check
// Base data model for every item type: a stable key and a description.

import { keyField } from '../fields/common.js';

const fields = foundry.data.fields;

/**
 * Base class for all Synterra item data.
 */
export default class ItemData extends foundry.abstract.TypeDataModel {
  /** Field labels live in lang/en.json under SYNTERRA.Fields.FIELDS.<field>.label. */
  static LOCALIZATION_PREFIXES = ['SYNTERRA.Fields'];

  /** @override */
  static defineSchema() {
    return {
      key: keyField(),
      description: new fields.HTMLField({ required: true, blank: true }),
    };
  }

  /**
   * Whether the item has Enc and can be carried. Physical items override this.
   *
   * @returns {boolean} False for abilities and states.
   */
  get isPhysical() {
    return false;
  }

  /**
   * Hook for values that need the owning actor's prepared data (skill ratings, prerequisites). Called at the end of
   * the actor's derived data, with the actor's system data as its argument, so attributes and bonuses are ready.
   * The base class has nothing to compute.
   */
  prepareActorDerived() {}
}
