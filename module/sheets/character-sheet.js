// @ts-check
// Character sheet: the shared actor sheet plus Anchor Points, XP, Backgrounds, the Drift tab and the Fraying story.

import { ECHO_TYPES, SYSTEM_ID } from '../constants.js';
import SynterraActorSheet from './actor-sheet.js';

const TEMPLATES = `systems/${SYSTEM_ID}/templates/actor/character`;

/**
 * Sheet for `character` actors.
 */
export default class CharacterSheet extends SynterraActorSheet {
  /** @override */
  static DEFAULT_OPTIONS = {
    classes: ['character'],
    position: { width: 780, height: 840 },
    actions: {
      addEcho: CharacterSheet.#onAddEcho,
      removeEcho: CharacterSheet.#onRemoveEcho,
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
    const TextEditor = foundry.applications.ux.TextEditor.implementation;
    const enrich = (html) => TextEditor.enrichHTML(html, { relativeTo: actor, secrets: actor.isOwner });
    return Object.assign(context, {
      echoTypes: Object.fromEntries(ECHO_TYPES.map((key) => [key, game.i18n.localize(`SYNTERRA.EchoType.${key}`)])),
      currentEarth: system.drift.currentEarth ? fromUuidSync(system.drift.currentEarth)?.name : null,
      echoesClaimed: system.drift.echoes.filter((echo) => echo.claimed).length,
      enriched: {
        ...context.enriched,
        biography: await enrich(system.biography),
        frayingStory: await enrich(system.fraying.story),
      },
    });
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
