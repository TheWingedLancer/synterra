// @ts-check
// Vehicle sheet: Structure, Speed and Handling (Player's Handbook, Chapter 16), its crew and passengers, and a
// Drive button that rolls the driver's vehicle skill with the vehicle's Handling.

import { ITEM_ERAS, SIZES, SYSTEM_ID, VEHICLE_POWER } from '../constants.js';

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;

const TEMPLATE = `systems/${SYSTEM_ID}/templates/actor/vehicle/vehicle.hbs`;

/** Skills a vehicle can be driven, ridden, piloted or sailed with. */
const VEHICLE_SKILLS = ['drive', 'riding', 'pilot-signal', 'pilot-lattice', 'sailing-iron', 'zero-g'];

/**
 * Sheet for `vehicle` actors.
 */
export default class VehicleSheet extends HandlebarsApplicationMixin(ActorSheetV2) {
  /** @override */
  static DEFAULT_OPTIONS = {
    classes: [SYSTEM_ID, 'sheet', 'actor', 'vehicle'],
    position: { width: 600, height: 640 },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: {
      drive: VehicleSheet.#onDrive,
      openOccupant: VehicleSheet.#onOpenOccupant,
      removeOccupant: VehicleSheet.#onRemoveOccupant,
    },
  };

  /** @override */
  static PARTS = { body: { template: TEMPLATE, scrollable: [''] } };

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const actor = this.actor;
    const system = actor.system;
    const options_ = (list, group) =>
      Object.fromEntries(list.map((key) => [key, game.i18n.localize(`SYNTERRA.${group}.${key}`)]));
    const TextEditor = foundry.applications.ux.TextEditor.implementation;
    return Object.assign(context, {
      actor,
      system,
      source: system._source,
      fields: system.schema.fields,
      editable: this.isEditable,
      eraOptions: options_(ITEM_ERAS, 'Era'),
      sizeOptions: options_(SIZES, 'Size'),
      powerOptions: options_(VEHICLE_POWER, 'VehiclePower'),
      skillOptions: options_(VEHICLE_SKILLS, 'VehicleSkill'),
      stateLabel: game.i18n.localize(`SYNTERRA.VehicleState.${system.state}`),
      occupants: system.occupants.map((occupant, index) => ({
        index,
        role: occupant.role,
        name: fromUuidSync(occupant.uuid)?.name ?? game.i18n.localize('SYNTERRA.Sheet.MissingActor'),
      })),
      roleOptions: options_(['driver', 'crew', 'passenger'], 'OccupantRole'),
      hasDriver: system.occupants.some((occupant) => occupant.role === 'driver'),
      enrichedNotes: await TextEditor.enrichHTML(system.notes, { relativeTo: actor, secrets: actor.isOwner }),
    });
  }

  /**
   * Turns the indexed occupant inputs back into the occupants array.
   *
   * @override
   */
  _processFormData(event, form, formData) {
    const data = super._processFormData(event, form, formData);
    const occupants = foundry.utils.getProperty(data, 'system.occupants');
    if (occupants && !Array.isArray(occupants)) {
      const current = this.actor.system.toObject().occupants;
      for (const [index, value] of Object.entries(occupants)) Object.assign(current[Number(index)] ?? {}, value);
      foundry.utils.setProperty(data, 'system.occupants', current);
    }
    return data;
  }

  /**
   * Dropping an actor on the sheet puts them aboard: as the driver if there isn't one, otherwise as a passenger.
   *
   * @override
   */
  async _onDropActor(event, actor) {
    if (!this.isEditable || actor.type === 'vehicle') return null;
    const occupants = this.actor.system.toObject().occupants;
    if (occupants.some((occupant) => occupant.uuid === actor.uuid)) return null;
    const role = occupants.some((occupant) => occupant.role === 'driver') ? 'passenger' : 'driver';
    occupants.push({ uuid: actor.uuid, role });
    await this.actor.update({ 'system.occupants': occupants });
    return actor;
  }

  /**
   * Rolls the driver's vehicle skill, with the vehicle's Handling as a modifier.
   *
   * @this {VehicleSheet}
   */
  static async #onDrive() {
    const system = this.actor.system;
    const occupant = system.occupants.find((entry) => entry.role === 'driver');
    const driver = occupant ? await fromUuid(occupant.uuid) : null;
    if (!driver) {
      ui.notifications.warn(game.i18n.localize('SYNTERRA.Sheet.NoDriver'));
      return;
    }
    await driver.rollSkill(system.skill, {
      extraModifiers: system.handling.value ? [{ key: 'handling', value: system.handling.value }] : [],
    });
  }

  /**
   * Opens an occupant's sheet.
   *
   * @this {VehicleSheet}
   * @param {PointerEvent} _event - The click.
   * @param {HTMLElement} target - An element with data-index.
   */
  static async #onOpenOccupant(_event, target) {
    const occupant = this.actor.system.occupants[Number(target.dataset.index)];
    (await fromUuid(occupant?.uuid ?? ''))?.sheet.render(true);
  }

  /**
   * Takes an occupant out of the vehicle.
   *
   * @this {VehicleSheet}
   * @param {PointerEvent} _event - The click.
   * @param {HTMLElement} target - An element with data-index.
   */
  static async #onRemoveOccupant(_event, target) {
    const occupants = this.actor.system.toObject().occupants;
    occupants.splice(Number(target.dataset.index), 1);
    await this.actor.update({ 'system.occupants': occupants });
  }
}
