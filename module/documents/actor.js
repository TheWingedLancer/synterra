// @ts-check
// Synterra's Actor document: lookups the rules engine needs, and automatic Bloodied and Down statuses.

import { SYSTEM_ID } from '../constants.js';

/**
 * Actor document class for every Synterra actor type.
 */
export default class SynterraActor extends Actor {
  /**
   * Whether the actor has a Facet or trait with a given key. Behavior Facets (Twin Strike, Quick Draw) are checked
   * this way instead of through Active Effects.
   *
   * @param {string} key - The Facet or trait key.
   * @returns {boolean} True when the actor has it.
   */
  hasAbility(key) {
    return this.items.some((item) => (item.type === 'facet' || item.type === 'trait') && item.system.key === key);
  }

  /**
   * The actor's skill item with a key, if it has one.
   *
   * @param {string} key - The skill key, such as 'medicine-signal'.
   * @returns {Item | undefined} The skill item.
   */
  getSkill(key) {
    return this.items.find((item) => item.type === 'skill' && item.system.key === key);
  }

  /**
   * Keeps the Bloodied and Down statuses in step with Health. Runs only on the client that made the update, so the
   * statuses are toggled once.
   *
   * @override
   * @param {object} changed - The changed data.
   * @param {object} options - Update options.
   * @param {string} userId - The user who made the update.
   */
  _onUpdate(changed, options, userId) {
    super._onUpdate(changed, options, userId);
    if (userId !== game.user.id || !('bloodied' in (this.system ?? {}))) return;
    this.#syncHealthStatuses().catch((error) => {
      console.error(`${SYSTEM_ID} | Could not update health statuses for ${this.id}`, error);
    });
  }

  /** Adds or removes Bloodied and Down to match the prepared data. */
  async #syncHealthStatuses() {
    for (const status of ['bloodied', 'down']) {
      const wanted = Boolean(this.system[status]);
      if (this.statuses.has(status) !== wanted) await this.toggleStatusEffect(status, { active: wanted });
    }
  }
}
