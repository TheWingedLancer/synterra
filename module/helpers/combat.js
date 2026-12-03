// @ts-check
// Combat arithmetic (Player's Handbook, Chapters 8 and 16; Bestiary, Chapter 1). Pure functions.

import { HIT_LOCATIONS, SIZE_MODIFIERS, VEHICLE_LOCATIONS, WOUND_SEVERITIES } from '../constants.js';

/**
 * Reverses a d100 result's digits to find the hit location: 37 hits location 73, and 00 stays 00 (100).
 *
 * @param {number} roll - The attack roll, 1-100.
 * @returns {number} The location roll, 1-100.
 */
export function reverseDigits(roll) {
  const digits = roll === 100 ? 0 : roll;
  const reversed = (digits % 10) * 10 + Math.floor(digits / 10);
  return reversed === 0 ? 100 : reversed;
}

/**
 * Looks up a location from a table of [highest roll, key] pairs.
 *
 * @param {ReadonlyArray<ReadonlyArray<number | string>>} table - The location table.
 * @param {number} value - The location roll, 1-100.
 * @returns {string} The location key.
 */
function lookup(table, value) {
  const row = table.find(([high]) => value <= Number(high));
  return String((row ?? table[table.length - 1])[1]);
}

/**
 * The location an attack hits, from the attack roll and the target's body plan.
 *
 * @param {number} attackRoll - The attack roll, 1-100.
 * @param {keyof typeof HIT_LOCATIONS} [bodyPlan='humanoid'] - The target's body plan.
 * @returns {string} The location key.
 */
export function hitLocation(attackRoll, bodyPlan = 'humanoid') {
  return lookup(HIT_LOCATIONS[bodyPlan] ?? HIT_LOCATIONS.humanoid, reverseDigits(attackRoll));
}

/**
 * The location an attack on a vehicle hits (Chapter 16).
 *
 * @param {number} attackRoll - The attack roll, 1-100.
 * @returns {string} The vehicle location key.
 */
export function vehicleHitLocation(attackRoll) {
  return lookup(VEHICLE_LOCATIONS, reverseDigits(attackRoll));
}

/**
 * @typedef {object} DamageInput
 * @property {number} dice - The weapon's rolled damage.
 * @property {number} [netDos=0] - Net DoS from the attack.
 * @property {number} [damageBonus=0] - Damage Bonus (melee and thrown only).
 * @property {number} [armor=0] - Armor at the location against this damage type.
 * @property {number} [ap=0] - Armor Piercing.
 * @property {number} [armorFactor=1] - Share of armor that counts (Crush: 0.5).
 */

/**
 * Damage taken (Chapter 8): weapon dice + net DoS + Damage Bonus − armor, with armor first reduced by AP.
 *
 * @param {DamageInput} input - The attack's numbers.
 * @returns {number} Damage taken, never below 0.
 */
export function damage({ dice, netDos = 0, damageBonus = 0, armor = 0, ap = 0, armorFactor = 1 }) {
  const effectiveArmor = Math.floor(Math.max(0, armor - ap) * armorFactor);
  return Math.max(0, dice + netDos + damageBonus - effectiveArmor);
}

/**
 * @typedef {object} AreaReaction
 * @property {'none' | 'dodge' | 'dive'} type - How the target reacted.
 * @property {boolean} [success] - Whether the reaction test succeeded.
 * @property {number} [dos] - Its DoS.
 */

/**
 * @typedef {object} AreaOutcome
 * @property {number} dice - Damage dice that still land, before armor.
 * @property {boolean} riderApplies - Whether the extra effect (Burning, Stunned, Prone) still applies.
 * @property {boolean} prone - Whether the target ends Prone from diving.
 */

/**
 * Outcome of an area attack for one target (Chapter 8). Dodge halves the damage, and 2+ DoS also avoids the extra
 * effect. A successful Dive for cover avoids everything and leaves the target Prone. Attacker DoS never add.
 *
 * @param {number} dice - The rolled damage.
 * @param {AreaReaction} reaction - The target's reaction.
 * @returns {AreaOutcome} What reaches the target.
 */
export function areaDamage(dice, reaction) {
  if (reaction.type === 'dive' && reaction.success) return { dice: 0, riderApplies: false, prone: true };
  if (reaction.type === 'dodge' && reaction.success) {
    return { dice: Math.floor(dice / 2), riderApplies: (reaction.dos ?? 0) < 2, prone: false };
  }
  return { dice, riderApplies: true, prone: false };
}

/**
 * Critical Wound severity (Chapter 8): d100 + 10 per point of damage below 0 Health. Enormous and Colossal
 * creatures treat every wound as one step less severe, and ignore Minor wounds.
 *
 * @param {number} roll - The d100 result.
 * @param {number} [belowZero=0] - Points of damage below 0 Health.
 * @param {{size?: string}} [options] - The wounded creature's Size.
 * @returns {string | null} The severity key, or null when the wound is ignored.
 */
export function criticalWoundSeverity(roll, belowZero = 0, { size = 'medium' } = {}) {
  const total = roll + 10 * Math.max(0, belowZero);
  let index;
  if (total <= 30) index = 0;
  else if (total <= 60) index = 1;
  else if (total <= 90) index = 2;
  else if (total <= 110) index = 3;
  else index = 4;
  if (size === 'enormous' || size === 'colossal') index -= 1;
  return index < 0 ? null : WOUND_SEVERITIES[index];
}

/**
 * Size modifier to attacks against a target (Bestiary, Chapter 1).
 *
 * @param {string} size - The target's Size.
 * @returns {number} The modifier.
 */
export function sizeToHit(size) {
  return SIZE_MODIFIERS[/** @type {keyof typeof SIZE_MODIFIERS} */ (size)]?.toHit ?? 0;
}

/**
 * Penalty for being outnumbered in melee (Chapter 8): −10 per enemy engaging you beyond the first, to a maximum of
 * −30, reduced by 10 for each time you've taken Crowd Fighter. Enemies two or more Sizes smaller don't count; pass
 * only the enemies that do.
 *
 * @param {number} enemies - Enemies engaging you that count.
 * @param {number} [crowdFighter=0] - Times Crowd Fighter has been taken (0-3).
 * @returns {number} The penalty, 0 or negative.
 */
export function outnumberedPenalty(enemies, crowdFighter = 0) {
  const penalty = Math.min(30, Math.max(0, enemies - 1) * 10);
  return -Math.max(0, penalty - 10 * crowdFighter);
}

/**
 * A vehicle's damage state (Chapter 16).
 *
 * @param {number} structure - Current Structure.
 * @param {number} max - Maximum Structure.
 * @returns {'intact' | 'damaged' | 'disabled' | 'destroyed'} The state.
 */
export function vehicleState(structure, max) {
  if (structure < -Math.floor(max / 2)) return 'destroyed';
  if (structure <= 0) return 'disabled';
  if (structure <= max / 2) return 'damaged';
  return 'intact';
}
