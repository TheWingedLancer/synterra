// @ts-check
// Character sheet (ApplicationV2). Shows the prepared data and edits it; every rule lives in the data models and
// helpers, so the sheet only formats and forwards.

import { ATTRIBUTES, ECHO_TYPES, ITEM_CARRIED_STATES, SYSTEM_ID } from '../constants.js';
import { roundsLeft } from '../helpers/ammo.js';
import { expandArrayFields, sheetItemActions } from './sheet-helpers.js';

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;

const TEMPLATES = `systems/${SYSTEM_ID}/templates/actor/character`;

/** Order and labels for skill groups on the Skills tab. */
const SKILL_GROUPS = [
  { id: 'universal', test: (s) => s.category === 'general' && s.era === 'universal' },
  { id: 'iron', test: (s) => s.category === 'general' && s.era === 'iron' },
  { id: 'signal', test: (s) => s.category === 'general' && s.era === 'signal' },
  { id: 'lattice', test: (s) => s.category === 'general' && s.era === 'lattice' },
  { id: 'language', test: (s) => s.category === 'language' },
  { id: 'tradition', test: (s) => s.category === 'tradition' },
  { id: 'discipline', test: (s) => s.category === 'discipline' },
];

/**
 * Sheet for `character` actors.
 */
export default class CharacterSheet extends HandlebarsApplicationMixin(ActorSheetV2) {
  /** @override */
  static DEFAULT_OPTIONS = {
    classes: [SYSTEM_ID, 'sheet', 'actor', 'character'],
    position: { width: 780, height: 840 },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: {
      rollAttribute: CharacterSheet.#onRollAttribute,
      rollSkill: CharacterSheet.#onRollSkill,
      rollWeapon: CharacterSheet.#onRollWeapon,
      reloadWeapon: CharacterSheet.#onReloadWeapon,
      castAbility: CharacterSheet.#onCastAbility,
      addEcho: CharacterSheet.#onAddEcho,
      removeEcho: CharacterSheet.#onRemoveEcho,
      ...sheetItemActions,
    },
  };

  /** @override */
  static PARTS = {
    header: { template: `${TEMPLATES}/header.hbs` },
    tabs: { template: 'templates/generic/tab-navigation.hbs' },
    main: { template: `${TEMPLATES}/main.hbs`, scrollable: [''] },
    skills: { template: `${TEMPLATES}/skills.hbs`, scrollable: [''] },
    gear: { template: `${TEMPLATES}/gear.hbs`, scrollable: [''] },
    abilities: { template: `${TEMPLATES}/abilities.hbs`, scrollable: [''] },
    drift: { template: `${TEMPLATES}/drift.hbs`, scrollable: [''] },
    notes: { template: `${TEMPLATES}/notes.hbs`, scrollable: [''] },
  };

  /** @override */
  static TABS = {
    primary: {
      tabs: ['main', 'skills', 'gear', 'abilities', 'drift', 'notes'].map((id) => ({ id })),
      initial: 'main',
      labelPrefix: 'SYNTERRA.Sheet.Tab',
    },
  };

  /** Array fields edited with indexed inputs, turned back into arrays on submit. */
  static ARRAY_FIELDS = ['system.drift.echoes'];

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const actor = this.actor;
    const system = actor.system;
    const items = [...actor.items].sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name));
    const ofType = (type) => items.filter((item) => item.type === type);
    const label = (group, key) => game.i18n.localize(`SYNTERRA.${group}.${key}`);
    const TextEditor = foundry.applications.ux.TextEditor.implementation;

    return Object.assign(context, {
      actor,
      system,
      source: actor.system._source,
      fields: actor.system.schema.fields,
      editable: this.isEditable,
      tabs: this._prepareTabs('primary'),
      attributes: ATTRIBUTES.map((key) => ({
        key,
        label: label('Attribute', key),
        abbr: label('AttributeAbbr', key),
        ...system.attributes[key],
      })),
      skillGroups: this.#skillGroups(ofType('skill'), label),
      weapons: ofType('weapon').map((item) => this.#weaponRow(item)),
      armor: ofType('armor'),
      gear: ofType('gear'),
      containers: ofType('container'),
      cyberware: ofType('cyberware'),
      facets: ofType('facet'),
      abilityGroups: [
        { type: 'spell', label: 'SYNTERRA.Sheet.Spells', list: ofType('spell') },
        { type: 'power', label: 'SYNTERRA.Sheet.Powers', list: ofType('power') },
      ],
      injuries: ofType('injury'),
      afflictions: ofType('affliction'),
      backgrounds: [...ofType('upbringing'), ...ofType('career')],
      carriedOptions: Object.fromEntries(ITEM_CARRIED_STATES.map((key) => [key, label('Carried', key)])),
      echoTypes: Object.fromEntries(ECHO_TYPES.map((key) => [key, label('EchoType', key)])),
      armorLocations: Object.entries(system.armor ?? {}).map(([key, values]) => ({
        label: label('Location', key),
        ...values,
      })),
      currentEarth: system.drift.currentEarth ? fromUuidSync(system.drift.currentEarth)?.name : null,
      echoesClaimed: system.drift.echoes.filter((echo) => echo.claimed).length,
      enriched: {
        biography: await TextEditor.enrichHTML(system.biography, { relativeTo: actor, secrets: actor.isOwner }),
        notes: await TextEditor.enrichHTML(system.notes, { relativeTo: actor, secrets: actor.isOwner }),
        frayingStory: await TextEditor.enrichHTML(system.fraying.story, { relativeTo: actor, secrets: actor.isOwner }),
      },
    });
  }

  /** @override */
  async _preparePartContext(partId, context, options) {
    const partContext = await super._preparePartContext(partId, context, options);
    partContext.tab = context.tabs[partId];
    return partContext;
  }

  /**
   * Groups skills for the Skills tab.
   *
   * @param {Item[]} skills - The actor's skill items.
   * @param {(group: string, key: string) => string} label - Localizer.
   * @returns {object[]} Groups with their rows.
   */
  #skillGroups(skills, label) {
    return SKILL_GROUPS.map((group) => ({
      id: group.id,
      label: game.i18n.localize(`SYNTERRA.Sheet.SkillGroup.${group.id}`),
      skills: skills
        .filter((item) => group.test(item.system))
        .map((item) => ({
          id: item.id,
          name: item.system.specialty ? `${item.name} (${item.system.specialty})` : item.name,
          key: item.system.key,
          attr: label('AttributeAbbr', item.system.attribute),
          training: item.system.training,
          rating: item.system.rating,
          starred: item.system.starred,
          signature: item.system.isSignature,
          adapted: item.system.adaptedSessions > 0,
        })),
    })).filter((group) => group.skills.length > 0);
  }

  /**
   * Formats a weapon for the Gear and Main tabs.
   *
   * @param {Item} item - The weapon.
   * @returns {object} The row.
   */
  #weaponRow(item) {
    const w = item.system;
    const skill = this.actor.getSkill(w.skill);
    return {
      item,
      id: item.id,
      name: item.name,
      rating: skill?.system.rating ?? '—',
      damage: w.damage,
      ap: w.ap,
      range: w.ranged ? `${w.range.short}/${w.range.long}` : `${game.i18n.localize('SYNTERRA.Sheet.Reach')} ${w.reach}`,
      cell: w.loadedCell ? game.i18n.localize(`SYNTERRA.Cell.${w.loadedCell}`) : null,
      ammo: w.ammo.kind
        ? {
            kind: game.i18n.localize(`SYNTERRA.AmmoKind.${w.ammo.kind}`),
            selected: this.actor.ammoFor(item)?.id ?? '',
            options: Object.fromEntries(
              this.actor.ammoOptions(item).map((ammo) => [ammo.id, `${ammo.name} (${roundsLeft(ammo.system)})`]),
            ),
            capacity: w.ammo.capacity,
            loaded: w.ammo.loaded,
          }
        : null,
    };
  }

  /** @override */
  _processFormData(event, form, formData) {
    return expandArrayFields(super._processFormData(event, form, formData), CharacterSheet.ARRAY_FIELDS);
  }

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options);
    // Inline edits of embedded items (training, carried state, quantity) update the item, not the actor.
    for (const input of this.element.querySelectorAll('[data-item-field]')) {
      input.addEventListener('change', (event) => this.#onItemFieldChange(event));
    }
  }

  /**
   * Saves an inline edit to an embedded item.
   *
   * @param {Event} event - The change event.
   * @returns {Promise<void>}
   */
  async #onItemFieldChange(event) {
    event.stopPropagation();
    const input = /** @type {HTMLInputElement} */ (event.currentTarget);
    const item = this.actor.items.get(input.closest('[data-item-id]')?.dataset.itemId ?? '');
    if (!item) return;
    let value = input.type === 'checkbox' ? input.checked : input.value;
    if (input.type === 'number') value = Number(value);
    if (value === '' && input.tagName === 'SELECT') value = null;
    await item.update({ [input.dataset.itemField]: value });
  }

  /**
   * Rolls an attribute test.
   *
   * @this {CharacterSheet}
   * @param {PointerEvent} _event - The click.
   * @param {HTMLElement} target - The clicked element.
   */
  static async #onRollAttribute(_event, target) {
    await this.actor.rollAttribute(target.dataset.attribute);
  }

  /**
   * Rolls a skill test.
   *
   * @this {CharacterSheet}
   * @param {PointerEvent} _event - The click.
   * @param {HTMLElement} target - The clicked element.
   */
  static async #onRollSkill(_event, target) {
    await this.actor.rollSkill(target.dataset.key);
  }

  /**
   * Attacks with a weapon.
   *
   * @this {CharacterSheet}
   * @param {PointerEvent} _event - The click.
   * @param {HTMLElement} target - The clicked element.
   */
  static async #onRollWeapon(_event, target) {
    await this.actor.rollWeapon(target.closest('[data-item-id]').dataset.itemId);
  }

  /**
   * Reloads a weapon from its chosen ammo.
   *
   * @this {CharacterSheet}
   * @param {PointerEvent} _event - The click.
   * @param {HTMLElement} target - The clicked element.
   */
  static async #onReloadWeapon(_event, target) {
    await this.actor.reloadWeapon(target.closest('[data-item-id]').dataset.itemId);
  }

  /**
   * Casts a spell or uses a power.
   *
   * @this {CharacterSheet}
   * @param {PointerEvent} _event - The click.
   * @param {HTMLElement} target - The clicked element.
   */
  static async #onCastAbility(_event, target) {
    await this.actor.castAbility(target.closest('[data-item-id]').dataset.itemId);
  }

  /**
   * Adds an empty Echo to the Drift tab.
   *
   * @this {CharacterSheet}
   */
  static async #onAddEcho() {
    const echoes = this.actor.system.toObject().drift.echoes;
    echoes.push({ type: 'record', earth: '', note: '', claimed: false });
    await this.actor.update({ 'system.drift.echoes': echoes });
  }

  /**
   * Removes an Echo.
   *
   * @this {CharacterSheet}
   * @param {PointerEvent} _event - The click.
   * @param {HTMLElement} target - The clicked element.
   */
  static async #onRemoveEcho(_event, target) {
    const echoes = this.actor.system.toObject().drift.echoes;
    echoes.splice(Number(target.dataset.index), 1);
    await this.actor.update({ 'system.drift.echoes': echoes });
  }
}
