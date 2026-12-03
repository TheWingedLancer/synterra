// @ts-check
// Pieces the actor and item sheets share: item actions and form-data clean-up.

/**
 * Turns indexed form fields back into arrays. A form posts `system.drift.echoes.0.note` as an object keyed "0",
 * "1" ...; ArrayFields need a real array.
 *
 * @param {Record<string, any>} data - Expanded form data.
 * @param {string[]} paths - Dotted paths of array fields.
 * @returns {Record<string, any>} The same data, with those paths as arrays.
 */
export function expandArrayFields(data, paths) {
  for (const path of paths) {
    const value = foundry.utils.getProperty(data, path);
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const ordered = Object.keys(value)
        .sort((a, b) => Number(a) - Number(b))
        .map((key) => value[key]);
      foundry.utils.setProperty(data, path, ordered);
    }
  }
  return data;
}

/**
 * Creates an embedded item of the clicked type and opens its sheet.
 *
 * @this {any}
 * @param {PointerEvent} _event - The click.
 * @param {HTMLElement} target - The clicked element, with data-type.
 */
async function onItemCreate(_event, target) {
  const type = target.dataset.type;
  const name = game.i18n.format('SYNTERRA.Sheet.NewItem', { type: game.i18n.localize(`TYPES.Item.${type}`) });
  const [item] = await this.document.createEmbeddedDocuments('Item', [{ name, type }]);
  item?.sheet.render(true);
}

/**
 * Opens an embedded item's sheet.
 *
 * @this {any}
 * @param {PointerEvent} _event - The click.
 * @param {HTMLElement} target - An element inside a [data-item-id] row.
 */
function onItemEdit(_event, target) {
  this.document.items.get(target.closest('[data-item-id]').dataset.itemId)?.sheet.render(true);
}

/**
 * Deletes an embedded item after confirming.
 *
 * @this {any}
 * @param {PointerEvent} _event - The click.
 * @param {HTMLElement} target - An element inside a [data-item-id] row.
 */
async function onItemDelete(_event, target) {
  const item = this.document.items.get(target.closest('[data-item-id]').dataset.itemId);
  await item?.deleteDialog();
}

/** Item actions for actor sheets. */
export const sheetItemActions = {
  itemCreate: onItemCreate,
  itemEdit: onItemEdit,
  itemDelete: onItemDelete,
};
