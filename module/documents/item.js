// @ts-check
// Synterra's Item document: gives every new item a stable key from its name.

import { slugify } from '../helpers/text.js';

/**
 * Item document class for every Synterra item type.
 */
export default class SynterraItem extends Item {
  /**
   * Fills in the key from the name when an item is created without one.
   *
   * @override
   * @param {object} data - Creation data.
   * @param {object} options - Creation options.
   * @param {User} user - The creating user.
   * @returns {Promise<boolean | void>} False to cancel creation.
   */
  async _preCreate(data, options, user) {
    const allowed = await super._preCreate(data, options, user);
    if (allowed === false) return false;
    if (!this.system.key) this.updateSource({ 'system.key': slugify(this.name) });
  }
}
