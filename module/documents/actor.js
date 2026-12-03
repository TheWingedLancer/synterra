// @ts-check
// Synterra's Actor document: lookups the rules engine needs, and automatic Bloodied and Down statuses.

import { SYSTEM_ID } from '../constants.js';
import { healthStatusChanges } from '../helpers/derived.js';
import { reloadPlan, roundsLeft, shotPlan, takeRounds } from '../helpers/ammo.js';
import { castingModifiers } from '../helpers/magic.js';
import { rollTest } from '../helpers/roll-test.js';
import { skillUse } from '../helpers/tests.js';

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
   * Rolls a bare attribute test.
   *
   * @param {string} key - The attribute key.
   * @returns {Promise<ChatMessage | null>} The test card.
   */
  async rollAttribute(key) {
    const value = this.system.attributes?.[key]?.value;
    if (value === null || value === undefined) return null;
    return rollTest(this, {
      label: game.i18n.localize(`SYNTERRA.Attribute.${key}`),
      attribute: key,
      rating: value,
      mode: 'attribute',
    });
  }

  /**
   * Rolls a skill test, using the skill's rating, half the attribute untrained, or INT −40 to Improvise.
   *
   * @param {string} key - The skill key.
   * @param {object} [extra] - Extra request fields (label, item, attack details).
   * @returns {Promise<ChatMessage | null>} The test card.
   */
  async rollSkill(key, extra = {}) {
    const { item, owned } = await this.resolveSkill(key);
    if (!item) {
      ui.notifications.warn(game.i18n.format('SYNTERRA.Test.UnknownSkill', { key }));
      return null;
    }
    const skill = item.system;
    const era = this.system.origin?.era;
    const use = skillUse({
      owned,
      rating: owned ? skill.rating : 0,
      attribute: this.system.attributes[skill.attribute]?.value ?? 0,
      intellect: this.system.attributes.int?.value ?? 0,
      starred: skill.starred,
      sameEra: skill.era === 'universal' || skill.era === era,
      jackOfAllWorlds: this.hasAbility('jack-of-all-worlds'),
    });
    if (!use.allowed) {
      ui.notifications.warn(game.i18n.format(`SYNTERRA.Test.${use.reason}`, { skill: item.name }));
      return null;
    }
    const name = skill.specialty ? `${item.name} (${skill.specialty})` : item.name;
    return rollTest(this, {
      label: name,
      attribute: use.mode === 'improvised' ? 'int' : skill.attribute,
      rating: use.rating,
      mode: use.mode,
      skill: key,
      ...extra,
    });
  }

  /**
   * Attacks with a weapon: a test of its skill, with the damage details saved on the card.
   *
   * @param {string} itemId - The weapon's id.
   * @returns {Promise<ChatMessage | null>} The test card.
   */
  async rollWeapon(itemId) {
    const weapon = this.items.get(itemId);
    if (!weapon || weapon.type !== 'weapon') return null;
    const w = weapon.system;
    const ammoItem = this.ammoFor(weapon);
    const shot = shotPlan(w.ammo, ammoItem ? roundsLeft(ammoItem.system) : 0);
    if (!shot.allowed) {
      ui.notifications.warn(game.i18n.format(`SYNTERRA.Ammo.${shot.reason}`, { weapon: weapon.name }));
      return null;
    }
    const addsStrength = !w.ranged || w.properties.has('thrown') || w.properties.has('damageBonus');
    const message = await this.rollSkill(w.skill, {
      label: weapon.name,
      item: weapon,
      attack: {
        mode: w.properties.has('area') ? 'area' : 'single',
        defense: w.ranged ? 'dodge' : 'parry',
        damage: w.damage,
        damageType: w.loadedCell === 'concussive' ? 'kinetic' : w.damageType,
        ap: w.ap,
        damageBonus: addsStrength ? (this.system.damageBonus ?? 0) : 0,
      },
    });
    if (!message) return null;
    if (w.ammo.capacity > 0) {
      await weapon.update({
        'system.ammo.loaded': shot.loaded,
        ...(shot.loaded === 0 && w.loadedCell ? { 'system.loadedCell': null } : {}),
      });
    }
    if (shot.take && ammoItem) await this.#useAmmo(ammoItem, shot.take);
    return message;
  }

  /**
   * The ammo item a weapon is set to use, if the actor still carries it and it still fits.
   *
   * @param {Item} weapon - The weapon.
   * @returns {Item | null} The ammo item.
   */
  ammoFor(weapon) {
    const ammo = this.items.get(weapon.system.ammo.itemId ?? '');
    return ammo?.type === 'gear' && ammo.system.ammoKind === weapon.system.ammo.kind ? ammo : null;
  }

  /**
   * The ammo items on this actor that fit a weapon.
   *
   * @param {Item} weapon - The weapon.
   * @returns {Item[]} Matching ammo with rounds left.
   */
  ammoOptions(weapon) {
    const kind = weapon.system.ammo.kind;
    if (!kind) return [];
    return this.items.filter(
      (item) => item.type === 'gear' && item.system.ammoKind === kind && roundsLeft(item.system) > 0,
    );
  }

  /**
   * Reloads a weapon from its chosen ammo: swaps in a fresh magazine, power pack or elemental cell, or tops up loose
   * rounds. Loading an elemental cell sets the weapon's damage effect to that cell's.
   *
   * @param {string} itemId - The weapon's id.
   * @returns {Promise<boolean>} Whether it reloaded.
   */
  async reloadWeapon(itemId) {
    const weapon = this.items.get(itemId);
    if (!weapon || weapon.type !== 'weapon') return false;
    const ammoItem = this.ammoFor(weapon);
    if (!ammoItem) {
      ui.notifications.warn(game.i18n.format('SYNTERRA.Ammo.ChooseFirst', { weapon: weapon.name }));
      return false;
    }
    const plan = reloadPlan(weapon.system.ammo, roundsLeft(ammoItem.system));
    if (!plan.allowed) {
      ui.notifications.warn(game.i18n.format(`SYNTERRA.Ammo.${plan.reason}`, { weapon: weapon.name }));
      return false;
    }
    await weapon.update({
      'system.ammo.loaded': plan.loaded,
      ...(weapon.system.ammo.kind === 'elementalCell' ? { 'system.loadedCell': ammoItem.system.cellType } : {}),
    });
    await this.#useAmmo(ammoItem, plan.take);
    return true;
  }

  /**
   * Takes rounds from an ammo item, opening the next unit when one runs out. An empty stack stays on the sheet at
   * quantity 0 so it can be restocked.
   *
   * @param {Item} ammoItem - The ammo.
   * @param {number} rounds - Rounds to take.
   */
  async #useAmmo(ammoItem, rounds) {
    const { quantity, value } = takeRounds(ammoItem.system, rounds);
    await ammoItem.update({ 'system.quantity': quantity, 'system.uses.value': value });
  }

  /**
   * Casts a spell or uses a power: a test of the Tradition or Discipline with Local Laws and cyberware modifiers,
   * then pays its Strain and any Mana Reserve whether it succeeds or fails (Chapters 9 and 10).
   *
   * @param {string} itemId - The spell or power's id.
   * @returns {Promise<ChatMessage | null>} The test card.
   */
  async castAbility(itemId) {
    const ability = this.items.get(itemId);
    if (!ability || !['spell', 'power'].includes(ability.type)) return null;
    const a = ability.system;
    const skill = this.#abilitySkill(ability);
    if (!skill) {
      ui.notifications.warn(game.i18n.format('SYNTERRA.Test.NoAbilitySkill', { name: ability.name }));
      return null;
    }
    const earth = SynterraActor.activeEarth();
    const localLaw =
      ability.type === 'spell' ? (earth?.system.mana ?? 'present') : (earth?.system.psiField ?? 'present');
    const casting = castingModifiers({
      kind: ability.type,
      localLaw,
      tier: a.tier,
      integrationUsed: this.system.integration?.used ?? 0,
      manaReserve: this.system.manaReserve?.value ?? 0,
    });
    if (!casting.allowed) {
      ui.notifications.warn(game.i18n.localize(`SYNTERRA.Casting.${casting.reason}`));
      return null;
    }
    const strain = a.strain * casting.strainMultiplier;
    const message = await this.rollSkill(skill.system.key, {
      label: ability.name,
      item: ability,
      fixedDifficulty: a.difficulty,
      extraModifiers: casting.modifier ? [{ key: 'localLaws', value: casting.modifier }] : [],
      attack: a.attack.mode === 'none' ? undefined : { ...a.attack, damageBonus: 0 },
      cast: { kind: ability.type, strain, manaReserveCost: casting.manaReserveCost, localLaw },
    });
    if (message) {
      const update = { 'system.strain.value': this.system.strain.value + strain };
      if (casting.manaReserveCost) {
        update['system.manaReserve.value'] = Math.max(0, this.system.manaReserve.value - casting.manaReserveCost);
      }
      await this.update(update);
    }
    return message;
  }

  /**
   * The skill a spell or power is cast with: its own Tradition or Discipline, or for Unbound spells and Open Mind
   * powers, the actor's best one.
   *
   * @param {Item} ability - The spell or power.
   * @returns {Item | undefined} The skill item.
   */
  #abilitySkill(ability) {
    const category = ability.type === 'spell' ? 'tradition' : 'discipline';
    const key = ability.type === 'spell' ? ability.system.tradition : ability.system.discipline;
    if (!ability.system.shared) return this.getSkill(key);
    return this.items
      .filter((item) => item.type === 'skill' && item.system.category === category)
      .sort((a, b) => b.system.rating - a.system.rating)[0];
  }

  /**
   * The journal page for the Earth the group is on, from the active Earth setting.
   *
   * @returns {JournalEntryPage | null} The page, or null when none is set.
   */
  static activeEarth() {
    const uuid = game.settings.get(SYSTEM_ID, 'activeEarth');
    return uuid ? fromUuidSync(uuid) : null;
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
