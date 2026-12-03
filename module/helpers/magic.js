// @ts-check
// Spells, powers, Local Laws, Strain side effects, Backlash and Psychic Feedback (Player's Handbook, Chapters 9-11).
// Pure functions.

import { MANA_MODIFIERS, PSI_MODIFIERS, TIER_TRAINING, TIER_XP } from '../constants.js';
import { integrationInterference } from './derived.js';

/**
 * @typedef {object} CastingInput
 * @property {'spell' | 'power'} kind - A magic spell or a psionic power.
 * @property {'null' | 'faint' | 'present' | 'rich' | 'wild'} localLaw - The Earth's mana (spells) or Psi Field (powers).
 * @property {number} tier - The spell or power's Tier, 1-4.
 * @property {number} [integrationUsed=0] - Cyberware Integration points used.
 * @property {number} [manaReserve=0] - Mana Reserve available (Mana Vessel).
 * @property {boolean} [spendReserveOnFaint=false] - Spend 1 MR to ignore the Faint penalty.
 */

/**
 * @typedef {object} CastingOutcome
 * @property {boolean} allowed - Whether it can be attempted at all.
 * @property {number} modifier - Total modifier from Local Laws, Mana Reserve and cyberware.
 * @property {number} strainMultiplier - 2 on a Null Psi Field, otherwise 1.
 * @property {number} manaReserveCost - MR spent (Null and Faint Earths).
 * @property {boolean} wild - Whether Wild side effects apply.
 * @property {string | null} reason - Why it isn't allowed, as a localization key suffix.
 */

/**
 * Works out the Local Laws side of casting a spell or using a power.
 *
 * @param {CastingInput} input - What is being cast, and where.
 * @returns {CastingOutcome} The modifiers and costs.
 */
export function castingModifiers({
  kind,
  localLaw,
  tier,
  integrationUsed = 0,
  manaReserve = 0,
  spendReserveOnFaint = false,
}) {
  const interference = integrationInterference(integrationUsed);
  const base = { strainMultiplier: 1, manaReserveCost: 0, wild: localLaw === 'wild', reason: null };

  if (kind === 'power') {
    return {
      ...base,
      allowed: true,
      modifier: PSI_MODIFIERS[localLaw] + interference,
      strainMultiplier: localLaw === 'null' ? 2 : 1,
    };
  }

  if (localLaw === 'null') {
    if (tier > 2) return { ...base, allowed: false, modifier: 0, reason: 'NullTierTooHigh' };
    if (manaReserve < tier) return { ...base, allowed: false, modifier: 0, reason: 'NullNoReserve' };
    return { ...base, allowed: true, modifier: -30 + interference, manaReserveCost: tier };
  }

  if (localLaw === 'faint' && spendReserveOnFaint && manaReserve >= 1) {
    return { ...base, allowed: true, modifier: interference, manaReserveCost: 1 };
  }

  return { ...base, allowed: true, modifier: /** @type {number} */ (MANA_MODIFIERS[localLaw]) + interference };
}

/**
 * Whether a casting roll on a Wild mana Earth also rolls on Backlash: any roll ending in 0 or 5 (Chapter 9).
 *
 * @param {number} roll - The casting roll, 1-100.
 * @returns {boolean} True when Backlash is triggered.
 */
export function wildManaBacklash(roll) {
  return roll % 5 === 0;
}

/**
 * Backlash result from a d10 (Chapter 9).
 *
 * @param {number} d10 - The d10 result, 1-10.
 * @returns {'health' | 'doubleStrain' | 'wrongTarget' | 'noticed'} The Backlash key.
 */
export function backlash(d10) {
  if (d10 <= 4) return 'health';
  if (d10 <= 7) return 'doubleStrain';
  if (d10 <= 9) return 'wrongTarget';
  return 'noticed';
}

/** Most d5 Psychic Feedback can deal. */
export const FEEDBACK_MAX_DICE = 5;

/**
 * Number of d5 Psychic Feedback deals (Chapter 10): 1d5 per DoF, to a maximum of 5d5. A doubles success on a Wild
 * Psi Field has no DoF and deals 1d5.
 *
 * @param {{success: boolean, dof: number}} result - The power roll's result.
 * @returns {number} Number of d5 to roll.
 */
export function psychicFeedbackDice(result) {
  if (result.success) return 1;
  return Math.min(FEEDBACK_MAX_DICE, Math.max(1, result.dof));
}

/**
 * Whether a power roll triggers Psychic Feedback: any fumble, and on a Wild Psi Field any doubles, even a success.
 *
 * @param {{fumble: boolean, doubles: boolean}} result - The power roll's result.
 * @param {boolean} wild - Whether the Psi Field is Wild.
 * @returns {boolean} True when Feedback happens.
 */
export function triggersFeedback(result, wild) {
  return result.fumble || (wild && result.doubles);
}

/**
 * Whether surviving Feedback can teach the next power in a Chain (Chapter 11): only if it left the psion Bloodied or
 * Down and they lived. The GM still decides.
 *
 * @param {{bloodied: boolean, down: boolean, dead: boolean}} state - The psion's state after the Feedback.
 * @returns {boolean} True when the GM may allow it.
 */
export function feedbackCanTeach({ bloodied, down, dead }) {
  return !dead && (bloodied || down);
}

/**
 * Training needed and XP cost to learn a spell or power of a Tier (Chapter 11).
 *
 * @param {number} tier - Tier 1-4.
 * @returns {{minTraining: number, xp: number}} The requirement.
 */
export function tierRequirement(tier) {
  const index = Math.min(4, Math.max(1, tier)) - 1;
  return { minTraining: TIER_TRAINING[index], xp: TIER_XP[index] };
}

/**
 * Starting spells or powers when a Tradition or Discipline is unlocked: RES ÷ 10, minimum 2.
 *
 * @param {number} res - Resonance.
 * @returns {number} Number of Tier 1 entries learned free.
 */
export function freeStartingAbilities(res) {
  return Math.max(2, Math.floor(res / 10));
}
