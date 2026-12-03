// @ts-check
// Field builders shared by several data models. Foundry's field classes are read from the `foundry` global, which
// exists when system scripts load; nothing here touches `game`, `canvas` or `ui`.

const fields = foundry.data.fields;

/**
 * Turns a list of keys into a choices object whose labels are localization keys, so Foundry localizes them in forms.
 *
 * @param {readonly string[]} keys - Choice keys.
 * @param {string} group - Localization group under SYNTERRA, such as 'Era'.
 * @returns {Record<string, string>} key -> 'SYNTERRA.<group>.<key>'.
 */
export function choices(keys, group) {
  return Object.fromEntries(keys.map((key) => [key, `SYNTERRA.${group}.${key}`]));
}

/**
 * A required string field limited to a list of keys.
 *
 * @param {readonly string[]} keys - Allowed keys.
 * @param {string} group - Localization group for the labels.
 * @param {string} initial - Default key.
 * @returns {foundry.data.fields.StringField} The field.
 */
export function choiceField(keys, group, initial) {
  return new fields.StringField({ required: true, blank: false, choices: choices(keys, group), initial });
}

/**
 * A whole number, at least `min`, defaulting to `initial`.
 *
 * @param {number} [initial=0] - Default value.
 * @param {{min?: number, max?: number, nullable?: boolean}} [options] - Limits.
 * @returns {foundry.data.fields.NumberField} The field.
 */
export function intField(initial = 0, { min = 0, max, nullable = false } = {}) {
  return new fields.NumberField({ required: true, nullable, integer: true, min, max, initial });
}

/**
 * A whole number that may be negative (modifiers, current Health).
 *
 * @param {number} [initial=0] - Default value.
 * @returns {foundry.data.fields.NumberField} The field.
 */
export function signedIntField(initial = 0) {
  return new fields.NumberField({ required: true, nullable: false, integer: true, initial });
}

/**
 * Prices in each Era's money. Items sold on every kind of Earth fill all three; others leave the rest empty.
 *
 * @returns {foundry.data.fields.SchemaField} The price field.
 */
export function priceField() {
  const amount = () => new fields.NumberField({ required: true, nullable: true, min: 0, initial: null });
  return new fields.SchemaField({ marks: amount(), dollars: amount(), credits: amount() });
}

/**
 * Kinetic, Ballistic and Energy armor values.
 *
 * @returns {foundry.data.fields.SchemaField} The armor field.
 */
export function armorValuesField() {
  return new fields.SchemaField({ kinetic: intField(0), ballistic: intField(0), energy: intField(0) });
}

/**
 * A stable kebab-case key that rules and other items use to find this item.
 *
 * @returns {foundry.data.fields.StringField} The key field.
 */
export function keyField() {
  return new fields.StringField({ required: true, blank: true, initial: '' });
}

/**
 * A list of skill keys.
 *
 * @returns {foundry.data.fields.ArrayField} The field.
 */
export function skillKeyList() {
  return new fields.ArrayField(new fields.StringField({ required: true, blank: false }));
}
