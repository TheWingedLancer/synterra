// @ts-check
// Text utilities. Pure functions.

/**
 * Turns a name into a kebab-case key: "Medicine (Signal)" -> "medicine-signal".
 *
 * @param {string} name - The item name.
 * @returns {string} The key.
 */
export function slugify(name) {
  return name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
