// @ts-check
// Ammunition: how many rounds a stack of ammo items holds, what a reload takes, and what a shot uses (Chapter 7).
// Ammo items track rounds per unit in `uses` (20 arrows, 10 bolts or shells, 3 magazines, 3 elemental cells,
// 1 power pack) and units in `quantity`.

import { LOOSE_AMMO } from '../constants.js';

/**
 * Whether an ammo kind loads one round at a time.
 *
 * @param {string | null} kind - The ammo kind.
 * @returns {boolean} True for arrows, bolts and shells.
 */
export function isLoose(kind) {
  return LOOSE_AMMO.includes(/** @type {any} */ (kind));
}

/**
 * Rounds left in a stack of ammo items.
 *
 * @param {{quantity: number, uses: {value: number | null, max: number | null}}} ammo - The ammo item's data.
 * @returns {number} Rounds (or magazines, cells, packs) left.
 */
export function roundsLeft({ quantity, uses }) {
  if (quantity <= 0) return 0;
  const max = uses.max ?? 1;
  const value = uses.value ?? max;
  return (quantity - 1) * max + value;
}

/**
 * Takes rounds from a stack of ammo items, opening a new unit when one runs out.
 *
 * @param {{quantity: number, uses: {value: number | null, max: number | null}}} ammo - The ammo item's data.
 * @param {number} rounds - Rounds to take.
 * @returns {{quantity: number, value: number}} The stack's new quantity and rounds left in the open unit.
 */
export function takeRounds(ammo, rounds) {
  const max = ammo.uses.max ?? 1;
  const left = Math.max(0, roundsLeft(ammo) - rounds);
  if (left === 0) return { quantity: 0, value: 0 };
  const quantity = Math.ceil(left / max);
  return { quantity, value: left - (quantity - 1) * max };
}

/**
 * What a reload takes from the ammo and leaves in the weapon. A magazine, cell or power pack is swapped whole (even
 * if rounds were left in the old one); loose rounds top the weapon up.
 *
 * @param {object} weapon - The weapon's ammo state.
 * @param {string | null} weapon.kind - Ammo kind.
 * @param {number} weapon.capacity - Rounds a full load holds.
 * @param {number} weapon.loaded - Rounds loaded now.
 * @param {number} available - Rounds in the chosen ammo stack.
 * @returns {{allowed: boolean, take: number, loaded: number, reason?: string}} The plan.
 */
export function reloadPlan({ kind, capacity, loaded }, available) {
  if (capacity <= 0) return { allowed: false, take: 0, loaded, reason: 'NoMagazine' };
  if (available <= 0) return { allowed: false, take: 0, loaded, reason: 'NoAmmo' };
  if (isLoose(kind)) {
    const take = Math.min(capacity - loaded, available);
    if (take <= 0) return { allowed: false, take: 0, loaded, reason: 'Full' };
    return { allowed: true, take, loaded: loaded + take };
  }
  return { allowed: true, take: 1, loaded: capacity };
}

/**
 * What one attack uses. Loaded weapons use rounds from the weapon; a bow draws an arrow from the quiver; anything
 * else (energy weapons without a tracked charge) isn't counted.
 *
 * @param {object} weapon - The weapon's ammo state.
 * @param {string | null} weapon.kind - Ammo kind.
 * @param {number} weapon.capacity - Rounds a full load holds.
 * @param {number} weapon.loaded - Rounds loaded now.
 * @param {number} weapon.perShot - Rounds one attack uses.
 * @param {number} available - Rounds in the selected ammo stack, for weapons that draw directly from it.
 * @returns {{allowed: boolean, loaded: number, take: number, reason?: string}} The plan.
 */
export function shotPlan({ kind, capacity, loaded, perShot }, available) {
  if (!kind) return { allowed: true, loaded, take: 0 };
  if (capacity > 0) {
    if (loaded < perShot) return { allowed: false, loaded, take: 0, reason: 'Empty' };
    return { allowed: true, loaded: loaded - perShot, take: 0 };
  }
  if (isLoose(kind)) {
    if (available < perShot) return { allowed: false, loaded, take: 0, reason: 'NoAmmo' };
    return { allowed: true, loaded, take: perShot };
  }
  return { allowed: true, loaded, take: 0 };
}
