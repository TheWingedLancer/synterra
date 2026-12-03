// @ts-check
// Synterra's Actor document: lookups the rules engine needs, and automatic Bloodied and Down statuses.

import { SYSTEM_ID } from '../constants.js';
import { healthStatusChanges } from '../helpers/derived.js';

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
   * Finds a skill for a test: the actor's own skill item if it has one, otherwise the definition from the Skills
   * compendium, so untrained use, Improvising and unlock costs work for skills the actor doesn't own.
   *
   * @param {string} key - The skill key.
   * @returns {Promise<{item: Item | null, owned: boolean}>} The skill item, and whether the actor owns it.
   */
  async resolveSkill(key) {
    const owned = this.getSkill(key);
    if (owned) return { item: owned, owned: true };
    return { item: await SynterraActor.skillDefinition(key), owned: false };
  }

  /**
   * Looks a skill up by key in the system's Skills compendium.
   *
   * @param {string} key - The skill key.
   * @returns {Promise<Item | null>} The compendium skill, or null when no skill has that key.
   */
  static async skillDefinition(key) {
    const pack = game.packs.get(`${SYSTEM_ID}.skills`);
    if (!pack) return null;
    const index = await pack.getIndex({ fields: ['system.key'] });
    const entry = index.find((doc) => doc.system?.key === key);
    return entry ? pack.getDocument(entry._id) : null;
  }

  /** The pending Bloodied and Down sync, so syncs run one at a time and each sees the last one's changes. */
  #statusSync = Promise.resolve();

  /**
   * Keeps the Bloodied and Down statuses in step with Health. Runs only on the client that made the update, so the
   * statuses are changed once. Syncs are queued: several quick Health changes would otherwise race, add a status
   * twice, or leave a stale one behind.
   *
   * @override
   * @param {object} changed - The changed data.
   * @param {object} options - Update options.
   * @param {string} userId - The user who made the update.
   */
  _onUpdate(changed, options, userId) {
    super._onUpdate(changed, options, userId);
    if (userId !== game.user.id || !('bloodied' in (this.system ?? {}))) return;
    this.#statusSync = this.#statusSync
      .then(() => this.#syncHealthStatuses())
      .catch((error) => console.error(`${SYSTEM_ID} | Could not update health statuses for ${this.id}`, error));
  }

  /** Adds, removes or de-duplicates Bloodied and Down to match the actor's current Health. */
  async #syncHealthStatuses() {
    /** @type {Record<string, any[]>} */
    const carriers = { bloodied: [], down: [] };
    for (const effect of this.effects) {
      for (const status of Object.keys(carriers)) if (effect.statuses.has(status)) carriers[status].push(effect);
    }
    const present = { bloodied: carriers.bloodied.length, down: carriers.down.length };
    const wanted = { bloodied: Boolean(this.system.bloodied), down: Boolean(this.system.down) };
    for (const { status, action } of healthStatusChanges(wanted, present)) {
      if (action === 'add') await this.toggleStatusEffect(status, { active: true });
      else {
        const remove = action === 'remove' ? carriers[status] : carriers[status].slice(1);
        await this.deleteEmbeddedDocuments(
          'ActiveEffect',
          remove.map((effect) => effect.id),
        );
      }
    }
  }
}
