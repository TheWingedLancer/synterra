// @ts-check
// Derived statistics (Player's Handbook, Chapters 3, 7, 9, 15 and 17; Bestiary, Chapter 1). Pure functions that take
// plain numbers, so the DataModels and the Node tests share one source of truth.

import { ARMOR_TYPES } from '../constants.js';

/**
 * Health: TOU ÷ 2 + STR ÷ 10, each rounded down, plus any bonus.
 *
 * @param {number} tou - Toughness.
 * @param {number} str - Strength.
 * @param {number} [bonus=0] - Bonus Health (Hard to Kill gives +5).
 * @returns {number} Maximum Health.
 */
export function healthMax(tou, str, bonus = 0) {
  return Math.floor(tou / 2) + Math.floor(str / 10) + bonus;
}

/**
 * Damage Bonus: STR tens digit − 2, minimum 0.
 *
 * @param {number} str - Strength.
 * @returns {number} The Damage Bonus.
 */
export function damageBonus(str) {
  return Math.max(0, Math.floor(str / 10) - 2);
}

/**
 * Initiative bonus: AGI ÷ 10 + PER ÷ 10, each rounded down. The combat roll adds 1d10.
 *
 * @param {number} agi - Agility.
 * @param {number} per - Perception.
 * @param {number} [bonus=0] - Initiative bonuses (Danger Instinct, reflex booster).
 * @returns {number} The Initiative bonus.
 */
export function initiativeBonus(agi, per, bonus = 0) {
  return Math.floor(agi / 10) + Math.floor(per / 10) + bonus;
}

/**
 * Movement multiplier for a creature's movement mode and Size (Bestiary, Chapter 1). Animals move at 3 × the normal
 * Move, Small animals at 2 ×, Tiny animals at 1 ×.
 *
 * @param {'person' | 'animal' | 'fixed'} mode - How the creature moves.
 * @param {string} size - Its Size.
 * @returns {number} The multiplier.
 */
export function moveMultiplier(mode, size) {
  if (mode !== 'animal') return 1;
  if (size === 'tiny') return 1;
  if (size === 'small') return 2;
  return 3;
}

/**
 * Base Move in yards: AGI ÷ 10 + 4, times the movement multiplier, plus bonuses (Fleet gives +2).
 *
 * @param {number} agi - Agility.
 * @param {number} [multiplier=1] - From moveMultiplier().
 * @param {number} [bonus=0] - Flat Move bonuses.
 * @returns {number} Move in yards, before encumbrance and Fatigue.
 */
export function baseMove(agi, multiplier = 1, bonus = 0) {
  return (Math.floor(agi / 10) + 4) * multiplier + bonus;
}

/**
 * Strain Threshold: (WIL + RES) ÷ 10.
 *
 * @param {number} wil - Will.
 * @param {number} res - Resonance.
 * @returns {number} The threshold.
 */
export function strainThreshold(wil, res) {
  return Math.floor((wil + res) / 10);
}

/**
 * Penalty to every test for Strain over the threshold: −10 per point over (Chapter 9). Permanent Strain from
 * cyberware counts toward the total.
 *
 * @param {number} strain - Temporary Strain.
 * @param {number} permanent - Permanent Strain.
 * @param {number} threshold - Strain Threshold.
 * @returns {number} The penalty, 0 or negative.
 */
export function strainPenalty(strain, permanent, threshold) {
  const over = strain + permanent - threshold;
  return over > 0 ? -10 * over : 0;
}

/**
 * Maximum Anchor Points: WIL ÷ 10, minimum 2, plus bonuses (Deep Anchor gives +1).
 *
 * @param {number} wil - Will.
 * @param {number} [bonus=0] - Bonus Anchor Points.
 * @returns {number} Maximum Anchor Points.
 */
export function anchorPointsMax(wil, bonus = 0) {
  return Math.max(2, Math.floor(wil / 10)) + bonus;
}

/**
 * Carry Limit: (STR + TOU) ÷ 5, rounded down, times a multiplier (Strong Back and animals double it).
 *
 * @param {number} str - Strength.
 * @param {number} tou - Toughness.
 * @param {number} [multiplier=1] - Carry multiplier.
 * @returns {number} The Carry Limit in Enc.
 */
export function carryLimit(str, tou, multiplier = 1) {
  return Math.floor((str + tou) / 5) * multiplier;
}

/**
 * @typedef {object} EncumbranceResult
 * @property {'unencumbered' | 'burdened' | 'overloaded' | 'immobile'} state - The encumbrance state.
 * @property {number} agilityPenalty - Penalty to Agility-based tests.
 * @property {number} physicalPenalty - Penalty to all physical tests.
 * @property {number} moveAdjust - Flat change to Move.
 * @property {boolean} moveHalved - Whether Move is halved.
 * @property {boolean} immobile - Whether the character can move only 1 yard per round.
 */

/**
 * Encumbrance state from total Enc and Carry Limit (Chapter 7).
 *
 * @param {number} total - Total Enc carried.
 * @param {number} limit - Carry Limit.
 * @returns {EncumbranceResult} The state and its penalties.
 */
export function encumbrance(total, limit) {
  const base = { agilityPenalty: 0, physicalPenalty: 0, moveAdjust: 0, moveHalved: false, immobile: false };
  if (total <= limit) return { state: 'unencumbered', ...base };
  if (total <= limit * 1.5) return { state: 'burdened', ...base, agilityPenalty: -10, moveAdjust: -2 };
  if (total <= limit * 2) return { state: 'overloaded', ...base, physicalPenalty: -20, moveHalved: true };
  return { state: 'immobile', ...base, physicalPenalty: -20, immobile: true };
}

/**
 * @typedef {object} FatigueEffects
 * @property {number} testPenalty - Penalty to all tests.
 * @property {number} moveAdjust - Change to Move in yards.
 * @property {number} carryAdjust - Change to Carry Limit.
 * @property {boolean} noSecondMove - Can't take a second Move.
 * @property {boolean} exhausted - Collapsed and unconscious.
 */

/**
 * Effects of a Fatigue level, 0-4 (Chapter 15).
 *
 * @param {number} level - Fatigue level.
 * @returns {FatigueEffects} The effects.
 */
export function fatigueEffects(level) {
  const clamped = Math.max(0, Math.min(4, Math.floor(level)));
  const steps = Math.min(clamped, 3);
  return {
    testPenalty: -10 * steps,
    moveAdjust: -2 * steps,
    carryAdjust: -3 * steps,
    noSecondMove: clamped >= 3,
    exhausted: clamped === 4,
  };
}

/**
 * Final Move after encumbrance and Fatigue.
 *
 * @param {number} move - Base Move from baseMove().
 * @param {EncumbranceResult} load - Encumbrance result.
 * @param {FatigueEffects} fatigue - Fatigue effects.
 * @returns {number} Move in yards, never below 1.
 */
export function finalMove(move, load, fatigue) {
  if (load.immobile) return 1;
  let result = move + load.moveAdjust + fatigue.moveAdjust;
  if (load.moveHalved) result = Math.floor(result / 2);
  return Math.max(1, result);
}

/**
 * Whether a character is Bloodied: Health at half its maximum or less, while still above 0.
 *
 * @param {number} health - Current Health.
 * @param {number} max - Maximum Health.
 * @returns {boolean} True when Bloodied.
 */
export function isBloodied(health, max) {
  return health > 0 && health <= max / 2;
}

/**
 * Whether a character is Down: Health 0 or less.
 *
 * @param {number} health - Current Health.
 * @returns {boolean} True when Down.
 */
export function isDown(health) {
  return health <= 0;
}

/**
 * Maximum Mana Reserve for a caster with the Mana Vessel Facet (Chapter 9). Reservoir holds RES ÷ 10, Font holds
 * RES ÷ 20 rounded up; both forms share one pool with the higher maximum.
 *
 * @param {number} res - Resonance.
 * @param {{reservoir?: boolean, font?: boolean}} forms - Which forms the caster has.
 * @returns {number} Maximum Mana Reserve, 0 without the Facet.
 */
export function manaReserveMax(res, { reservoir = false, font = false }) {
  const reservoirMax = reservoir ? Math.floor(res / 10) : 0;
  const fontMax = font ? Math.ceil(res / 20) : 0;
  return Math.max(reservoirMax, fontMax);
}

/**
 * Cyberware Integration limit: TOU ÷ 10 (Chapter 17).
 *
 * @param {number} tou - Toughness.
 * @returns {number} Integration points the body can take.
 */
export function integrationLimit(tou) {
  return Math.floor(tou / 10);
}

/**
 * Penalty to every Tradition and Discipline test from installed cyberware: −5 per Integration point (Chapter 17).
 *
 * @param {number} used - Integration points used.
 * @returns {number} The penalty, 0 or negative.
 */
export function integrationInterference(used) {
  return used > 0 ? -5 * used : 0;
}

/** Armor coverage words from the Handbook's armor table, expanded to humanoid location keys. */
const COVERAGE_LOCATIONS = Object.freeze({
  head: ['head'],
  arms: ['rightArm', 'leftArm'],
  torso: ['torso'],
  legs: ['rightLeg', 'leftLeg'],
});

/**
 * Expands armor coverage (head, arms, torso, legs, all) into location keys. 'all' is kept as it is, so it covers
 * every location of any body plan.
 *
 * @param {string[]} coverage - Coverage words.
 * @returns {string[]} Location keys.
 */
export function expandCoverage(coverage) {
  return coverage.flatMap(
    (part) => COVERAGE_LOCATIONS[/** @type {keyof typeof COVERAGE_LOCATIONS} */ (part)] ?? [part],
  );
}

/**
 * @typedef {object} CarriedItem
 * @property {string} type - Item type.
 * @property {number} enc - Enc per item.
 * @property {number} quantity - How many.
 * @property {string} carried - worn, equipped, carried or stored.
 * @property {string | null} containerId - The container holding it, if any.
 */

/**
 * Total Enc a character carries (Chapter 7): everything worn or carried outside containers, plus the containers
 * themselves. Items inside containers and stored items count 0. Armor carried rather than worn counts double.
 *
 * @param {CarriedItem[]} items - Physical items.
 * @returns {number} Total Enc.
 */
export function totalEnc(items) {
  return items.reduce((sum, item) => {
    if (item.carried === 'stored' || item.containerId) return sum;
    const each = item.type === 'armor' && item.carried !== 'worn' ? item.enc * 2 : item.enc;
    return sum + each * item.quantity;
  }, 0);
}

/**
 * @typedef {{kinetic: number, ballistic: number, energy: number}} ArmorValues
 */

/**
 * @typedef {object} WornArmor
 * @property {string[]} coverage - Location keys the armor covers.
 * @property {number} kinetic - Kinetic armor.
 * @property {number} ballistic - Ballistic armor.
 * @property {number} energy - Energy armor.
 */

/**
 * Armor at each location: the best worn piece for each damage type, plus natural armor and flat bonuses (subdermal
 * armor and spells stack on top).
 *
 * @param {string[]} locations - The body plan's location keys.
 * @param {WornArmor[]} worn - Worn armor and barding.
 * @param {ArmorValues} [natural] - Natural armor, covering every location.
 * @param {Partial<ArmorValues>} [bonus] - Flat bonuses on every location.
 * @returns {Record<string, ArmorValues>} Armor by location.
 */
export function armorByLocation(locations, worn, natural, bonus = {}) {
  /** @type {Record<string, ArmorValues>} */
  const result = {};
  for (const location of locations) {
    const values = { kinetic: 0, ballistic: 0, energy: 0 };
    for (const type of ARMOR_TYPES) {
      const best = worn
        .filter((piece) => piece.coverage.includes(location) || piece.coverage.includes('all'))
        .reduce((max, piece) => Math.max(max, piece[type] ?? 0), 0);
      values[type] = best + (natural?.[type] ?? 0) + (bonus[type] ?? 0);
    }
    result[location] = values;
  }
  return result;
}

/**
 * Psychic armor: WIL ÷ 10, on every location (Chapter 8).
 *
 * @param {number} wil - Will.
 * @returns {number} Psychic armor.
 */
export function psychicArmor(wil) {
  return Math.floor(wil / 10);
}

/**
 * @typedef {object} StatusChange
 * @property {string} status - The status id.
 * @property {'add' | 'remove' | 'dedupe'} action - Add it, remove every copy, or keep one copy and remove the rest.
 */

/**
 * Works out how to bring the automatic Bloodied and Down statuses in line with Health.
 *
 * @param {{bloodied: boolean, down: boolean}} wanted - Whether each status should be on.
 * @param {Record<string, number>} present - How many effects currently carry each status.
 * @returns {StatusChange[]} The changes to make, in order.
 */
export function healthStatusChanges(wanted, present) {
  /** @type {StatusChange[]} */
  const changes = [];
  for (const status of /** @type {const} */ (['bloodied', 'down'])) {
    const count = present[status] ?? 0;
    if (wanted[status] && count === 0) changes.push({ status, action: 'add' });
    else if (!wanted[status] && count > 0) changes.push({ status, action: 'remove' });
    else if (wanted[status] && count > 1) changes.push({ status, action: 'dedupe' });
  }
  return changes;
}
