// @ts-check
// One item sheet for all fourteen item types. The Details tab is built from each type's DataModel schema, so a new
// field appears on the sheet as soon as it's added to the model and given a label in lang/en.json.

import { SYSTEM_ID } from '../constants.js';

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;
const fields = foundry.data.fields;

const TEMPLATES = `systems/${SYSTEM_ID}/templates/item`;

/** Fields shown elsewhere on the sheet, or not edited by hand. */
const HIDDEN_FIELDS = new Set(['system.description', 'system.ammo.itemId', 'system.containerId']);

/**
 * Sheet for every Synterra item type.
 */
export default class SynterraItemSheet extends HandlebarsApplicationMixin(ItemSheetV2) {
  /** @override */
  static DEFAULT_OPTIONS = {
    classes: [SYSTEM_ID, 'sheet', 'item'],
    position: { width: 560, height: 640 },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: {
      effectCreate: SynterraItemSheet.#onEffectCreate,
      effectEdit: SynterraItemSheet.#onEffectEdit,
      effectDelete: SynterraItemSheet.#onEffectDelete,
    },
  };

  /** @override */
  static PARTS = {
    header: { template: `${TEMPLATES}/header.hbs` },
    tabs: { template: 'templates/generic/tab-navigation.hbs' },
    description: { template: `${TEMPLATES}/description.hbs`, scrollable: [''] },
    details: { template: `${TEMPLATES}/details.hbs`, scrollable: [''] },
    effects: { template: `${TEMPLATES}/effects.hbs`, scrollable: [''] },
  };

  /** @override */
  static TABS = {
    primary: {
      tabs: ['description', 'details', 'effects'].map((id) => ({ id })),
      initial: 'description',
      labelPrefix: 'SYNTERRA.Sheet.Tab',
    },
  };

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const item = this.item;
    const editable = this.isEditable;
    const TextEditor = foundry.applications.ux.TextEditor.implementation;
    return Object.assign(context, {
      item,
      system: item.system,
      fields: item.system.schema.fields,
      editable,
      typeLabel: game.i18n.localize(`TYPES.Item.${item.type}`),
      tabs: this._prepareTabs('primary'),
      enrichedDescription: await TextEditor.enrichHTML(item.system.description, { relativeTo: item }),
      detailRows: this.#detailRows(item.system.schema, item.system._source, 'system', editable),
      effects: item.effects.map((effect) => ({
        id: effect.id,
        name: effect.name,
        img: effect.img,
        disabled: effect.disabled,
      })),
    });
  }

  /** @override */
  async _preparePartContext(partId, context, options) {
    const partContext = await super._preparePartContext(partId, context, options);
    partContext.tab = context.tabs[partId];
    return partContext;
  }

  /**
   * Builds form rows for every field in a schema, recursing into nested schemas.
   *
   * @param {foundry.data.fields.SchemaField} schema - The schema to render.
   * @param {object} source - The stored values for that schema.
   * @param {string} prefix - The form name prefix ("system", "system.range" ...).
   * @param {boolean} editable - Whether inputs can be changed.
   * @returns {{heading?: string, html?: string, note?: string}[]} Rows for the template.
   */
  #detailRows(schema, source, prefix, editable) {
    const rows = [];
    for (const [name, field] of Object.entries(schema.fields)) {
      const path = `${prefix}.${name}`;
      if (HIDDEN_FIELDS.has(path)) continue;
      const value = source?.[name];
      if (field instanceof fields.SchemaField) {
        rows.push({ heading: field.label || name });
        rows.push(...this.#detailRows(field, value, path, editable));
      } else if (field instanceof fields.ArrayField || field instanceof fields.SetField) {
        rows.push(this.#listRow(field, value, path, editable));
      } else {
        const group = field.toFormGroup({ localize: true }, { name: path, value, localize: true, disabled: !editable });
        rows.push({ html: group.outerHTML });
      }
    }
    return rows;
  }

  /**
   * A row for a list field: a multi-select when its entries have choices, comma-separated text for plain text
   * lists, and a read-only summary for lists of records (edited on a later sheet).
   *
   * @param {foundry.data.fields.ArrayField} field - The list field.
   * @param {any[]} value - Its stored value.
   * @param {string} path - Its form name.
   * @param {boolean} editable - Whether it can be changed.
   * @returns {{html?: string, note?: string}} The row.
   */
  #listRow(field, value, path, editable) {
    const element = field.element;
    const list = [...(value ?? [])];
    if (element.choices) {
      const group = field.toFormGroup(
        { localize: true },
        { name: path, value: list, localize: true, disabled: !editable, type: 'checkboxes' },
      );
      return { html: group.outerHTML };
    }
    if (element instanceof fields.StringField) {
      const input = foundry.applications.fields.createTextInput({
        name: path,
        value: list.join(', '),
        disabled: !editable,
      });
      input.dataset.list = 'true';
      const group = foundry.applications.fields.createFormGroup({
        label: field.label,
        hint: game.i18n.localize('SYNTERRA.Sheet.CommaList'),
        input,
        localize: true,
      });
      return { html: group.outerHTML };
    }
    return {
      note: game.i18n.format('SYNTERRA.Sheet.ListSummary', {
        label: game.i18n.localize(field.label || path),
        n: list.length,
      }),
    };
  }

  /**
   * Turns comma-separated text lists back into arrays before the update.
   *
   * @override
   */
  _processFormData(event, form, formData) {
    const data = super._processFormData(event, form, formData);
    for (const input of form.querySelectorAll('input[data-list]')) {
      const text = /** @type {HTMLInputElement} */ (input).value;
      foundry.utils.setProperty(
        data,
        /** @type {HTMLInputElement} */ (input).name,
        text
          .split(',')
          .map((part) => part.trim())
          .filter(Boolean),
      );
    }
    return data;
  }

  /**
   * Adds an Active Effect that applies to the owning actor while the item is in use.
   *
   * @this {SynterraItemSheet}
   */
  static async #onEffectCreate() {
    const [effect] = await this.item.createEmbeddedDocuments('ActiveEffect', [
      { name: this.item.name, img: this.item.img, transfer: true },
    ]);
    effect?.sheet.render(true);
  }

  /**
   * Opens an effect's configuration.
   *
   * @this {SynterraItemSheet}
   * @param {PointerEvent} _event - The click.
   * @param {HTMLElement} target - An element inside a [data-effect-id] row.
   */
  static #onEffectEdit(_event, target) {
    this.item.effects.get(target.closest('[data-effect-id]').dataset.effectId)?.sheet.render(true);
  }

  /**
   * Deletes an effect after confirming.
   *
   * @this {SynterraItemSheet}
   * @param {PointerEvent} _event - The click.
   * @param {HTMLElement} target - An element inside a [data-effect-id] row.
   */
  static async #onEffectDelete(_event, target) {
    await this.item.effects.get(target.closest('[data-effect-id]').dataset.effectId)?.deleteDialog();
  }
}
