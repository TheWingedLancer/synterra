// @ts-check
// NPC and creature sheet: a compact stat block in the Bestiary's layout (attributes, derived values, armor, attacks,
// skills, Facets, traits, spells and powers), plus Gear and Notes tabs. Everything rolls like the character sheet.

import { BODY_PLANS, SIZES, SYSTEM_ID, THREATS } from '../constants.js';
import SynterraActorSheet from './actor-sheet.js';

const TEMPLATES = `systems/${SYSTEM_ID}/templates/actor/npc`;

/** Movement types a creature can list beside its Move. */
const EXTRA_MOVEMENT = ['fly', 'swim', 'climb', 'burrow'];

/**
 * Sheet for `npc` and `creature` actors.
 */
export default class NpcSheet extends SynterraActorSheet {
  /** @override */
  static DEFAULT_OPTIONS = {
    classes: ['npc'],
    position: { width: 680, height: 780 },
  };

  /** @override */
  static PARTS = {
    header: { template: `${TEMPLATES}/header.hbs` },
    tabs: { template: 'templates/generic/tab-navigation.hbs' },
    stats: { template: `${TEMPLATES}/stats.hbs`, scrollable: [''] },
    gear: { template: `${TEMPLATES}/gear.hbs`, scrollable: [''] },
    notes: { template: `${TEMPLATES}/notes.hbs`, scrollable: [''] },
  };

  /** @override */
  static TABS = {
    primary: {
      tabs: ['stats', 'gear', 'notes'].map((id) => ({ id })),
      initial: 'stats',
      labelPrefix: 'SYNTERRA.Sheet.Tab',
    },
  };

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const actor = this.actor;
    const system = actor.system;
    const isCreature = actor.type === 'creature';
    const options_ = (list, group) =>
      Object.fromEntries(list.map((key) => [key, game.i18n.localize(`SYNTERRA.${group}.${key}`)]));
    const TextEditor = foundry.applications.ux.TextEditor.implementation;
    const enrich = (html) => TextEditor.enrichHTML(html ?? '', { relativeTo: actor, secrets: actor.isOwner });
    const skills = context.skills
      .map((item) => ({
        id: item.id,
        key: item.system.key,
        name: item.system.specialty ? `${item.name} (${item.system.specialty})` : item.name,
        rating: item.system.rating,
        training: item.system.training,
      }))
      .sort((a, b) => b.rating - a.rating || a.name.localeCompare(b.name));
    return Object.assign(context, {
      isCreature,
      typeLabel: game.i18n.localize(`TYPES.Actor.${actor.type}`),
      skillList: skills,
      threatOptions: options_(THREATS, 'Threat'),
      sizeOptions: options_(SIZES, 'Size'),
      bodyPlanOptions: options_(BODY_PLANS, 'BodyPlan'),
      extraMovement: EXTRA_MOVEMENT.map((key) => ({
        key,
        label: game.i18n.localize(`SYNTERRA.Fields.FIELDS.movement.FIELDS.${key}.label`),
        value: system._source.movement?.[key] ?? null,
      })),
      fixedMove: isCreature && system.movement.mode === 'fixed',
      armorSummary: this.#armorSummary(context.armorLocations),
      enriched: {
        ...context.enriched,
        behavior: isCreature ? await enrich(system.behavior) : '',
        biography: isCreature ? '' : await enrich(system.biography),
      },
    });
  }

  /**
   * Armor as one line when every location matches (the usual case for creatures), or per location otherwise.
   *
   * @param {{label: string, kinetic: number, ballistic: number, energy: number}[]} locations - Armor by location.
   * @returns {{uniform: boolean, kinetic?: number, ballistic?: number, energy?: number}} The summary.
   */
  #armorSummary(locations) {
    if (!locations.length) return { uniform: true, kinetic: 0, ballistic: 0, energy: 0 };
    const [first] = locations;
    const same = locations.every(
      (loc) => loc.kinetic === first.kinetic && loc.ballistic === first.ballistic && loc.energy === first.energy,
    );
    return same
      ? { uniform: true, kinetic: first.kinetic, ballistic: first.ballistic, energy: first.energy }
      : { uniform: false };
  }
}
