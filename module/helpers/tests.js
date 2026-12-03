// @ts-check
// The core test: target numbers, Degrees of Success and Failure, criticals, fumbles, opposed and extended tests
// (Player's Handbook, Chapter 2). Pure functions: no Foundry API, no live dice.

/** Lowest and highest target a test can have after every modifier. */
export const MIN_TARGET = 5;
export const MAX_TARGET = 95;

/**
 * @typedef {object} TargetInput
 * @property {number} rating - Skill rating (attribute + training) or a bare attribute.
 * @property {number} [difficulty=0] - Difficulty modifier, from +40 (Trivial) to -40 (Heroic).
 * @property {number[]} [modifiers=[]] - Every other situational modifier.
 */

/**
 * @typedef {object} TargetResult
 * @property {number} target - The clamped target number.
 * @property {number} raw - The target before clamping.
 * @property {number} ignoredPenalty - Difficulty penalty cancelled by a rating above 100.
 */

/**
 * Works out a test's target number. A rating above 100 cancels 10 points of difficulty penalty for each full 10
 * points over 100, then the result is clamped to 05-95.
 *
 * @param {TargetInput} input - The rating and modifiers.
 * @returns {TargetResult} The target number and how it was reached.
 */
export function targetNumber({ rating, difficulty = 0, modifiers = [] }) {
  const overHundred = Math.max(0, Math.floor((rating - 100) / 10)) * 10;
  const ignoredPenalty = difficulty < 0 ? Math.min(-difficulty, overHundred) : 0;
  const raw = rating + difficulty + ignoredPenalty + modifiers.reduce((sum, value) => sum + value, 0);
  return { target: Math.min(MAX_TARGET, Math.max(MIN_TARGET, raw)), raw, ignoredPenalty };
}

/**
 * Tens digit of a d100 result, treating 00 (100) as 10.
 *
 * @param {number} value - A d100 result or a target number.
 * @returns {number} The tens digit.
 */
export function tensDigit(value) {
  return Math.floor(value / 10);
}

/**
 * Whether a d100 result is a double (11, 22 ... 99, or 00).
 *
 * @param {number} roll - The d100 result, 1-100.
 * @returns {boolean} True for doubles.
 */
export function isDouble(roll) {
  return roll === 100 || (roll % 11 === 0 && roll < 100);
}

/**
 * @typedef {object} TestResult
 * @property {number} roll - The d100 result, 1-100.
 * @property {number} target - The target number it was tested against.
 * @property {boolean} success - Whether the test succeeded.
 * @property {number} dos - Degrees of Success (0 on a failure).
 * @property {number} dof - Degrees of Failure (0 on a success).
 * @property {boolean} critical - A Critical Success.
 * @property {boolean} fumble - A Fumble.
 * @property {boolean} doubles - Whether the roll was a double.
 */

/**
 * Evaluates a d100 roll against a target. 01 always succeeds as a critical; 00 always fails as a fumble.
 *
 * @param {number} roll - The d100 result, 1-100 (00 is 100).
 * @param {number} target - The target number.
 * @returns {TestResult} The outcome.
 */
export function evaluateRoll(roll, target) {
  if (!Number.isInteger(roll) || roll < 1 || roll > 100) throw new RangeError(`d100 roll out of range: ${roll}`);
  const doubles = isDouble(roll);
  const success = roll === 1 || (roll !== 100 && roll <= target);
  const degrees = success ? tensDigit(target) - tensDigit(roll) + 1 : tensDigit(roll) - tensDigit(target) + 1;
  return {
    roll,
    target,
    success,
    dos: success ? Math.max(1, degrees) : 0,
    dof: success ? 0 : Math.max(1, degrees),
    critical: roll === 1 || (doubles && success),
    fumble: roll === 100 || (doubles && !success),
    doubles,
  };
}

/**
 * Swaps the tens and units of a d100 result (an Anchor Point Flip). 82 becomes 28, 07 becomes 70, 00 stays 00.
 *
 * @param {number} roll - The d100 result, 1-100.
 * @returns {number} The flipped result, 1-100.
 */
export function flipRoll(roll) {
  const digits = roll === 100 ? 0 : roll;
  const flipped = (digits % 10) * 10 + Math.floor(digits / 10);
  return flipped === 0 ? 100 : flipped;
}

/**
 * Adds Degrees of Success to a successful result (an Anchor Point's +1 DoS). Failures are unchanged.
 *
 * @param {TestResult} result - The result to improve.
 * @param {number} [amount=1] - Degrees to add.
 * @returns {TestResult} A new result.
 */
export function addDos(result, amount = 1) {
  return result.success ? { ...result, dos: result.dos + amount } : result;
}

/**
 * @typedef {object} OpposedResult
 * @property {'actor' | 'defender'} winner - Who wins. Ties go to the defender.
 * @property {number} netDos - The actor's DoS minus the defender's (0 when the defender wins).
 * @property {boolean} bothFailed - Both sides failed: the fewer DoF wins, or nothing changes.
 */

/**
 * Resolves an opposed test (Chapter 2). If only one side succeeds, it wins. If both succeed, more DoS wins. If both
 * fail, fewer DoF wins. Ties go to the defender, who protects the way things are.
 *
 * @param {TestResult} actor - The side trying to change things (the attacker).
 * @param {TestResult | null} defender - The defender's result, or null when they can't react.
 * @returns {OpposedResult} The outcome.
 */
export function resolveOpposed(actor, defender) {
  if (!defender) {
    return { winner: actor.success ? 'actor' : 'defender', netDos: actor.dos, bothFailed: false };
  }
  if (actor.success && !defender.success) return { winner: 'actor', netDos: actor.dos, bothFailed: false };
  if (!actor.success && defender.success) return { winner: 'defender', netDos: 0, bothFailed: false };
  if (actor.success) {
    const net = actor.dos - defender.dos;
    return net > 0
      ? { winner: 'actor', netDos: net, bothFailed: false }
      : { winner: 'defender', netDos: 0, bothFailed: false };
  }
  return { winner: actor.dof < defender.dof ? 'actor' : 'defender', netDos: 0, bothFailed: true };
}

/**
 * Resolves an attack against a defender's reaction. An attack must succeed to hit; a failed attack misses even
 * when the defender also fails.
 *
 * @param {TestResult} attack - The attack roll.
 * @param {TestResult | null} reaction - The Parry, Dodge or Dive, or null when the target can't react.
 * @returns {{hit: boolean, netDos: number}} Whether it hit, and the net DoS that add to damage.
 */
export function resolveAttack(attack, reaction) {
  if (!attack.success) return { hit: false, netDos: 0 };
  const defenderDos = reaction?.success ? reaction.dos : 0;
  const net = attack.dos - defenderDos;
  return net > 0 ? { hit: true, netDos: net } : { hit: false, netDos: 0 };
}

/**
 * Adds one roll to an extended test (Chapter 2). DoF subtract from the total, which can't go below 0; a result that
 * would take it below 0 causes a Complication instead.
 *
 * @param {number} total - DoS built up so far.
 * @param {TestResult} result - The latest roll.
 * @returns {{total: number, complication: boolean}} The new total, and whether a Complication happened.
 */
export function addToExtended(total, result) {
  if (result.success) return { total: total + result.dos, complication: false };
  const next = total - result.dof;
  return next < 0 ? { total: 0, complication: true } : { total: next, complication: false };
}

/**
 * The target for a skill used without training (Chapter 2): half the governing attribute, rounded down.
 *
 * @param {number} attribute - The governing attribute.
 * @returns {number} The untrained rating.
 */
export function untrainedRating(attribute) {
  return Math.floor(attribute / 2);
}

/** Penalty for Improvising a skill from another Era with INT (Chapter 2), and with Jack of All Worlds (Chapter 6). */
export const IMPROVISE_PENALTY = -40;
export const IMPROVISE_PENALTY_JACK = -20;

/** Difficulty levels and their modifiers (Chapter 2), easiest first. Keys label as SYNTERRA.Difficulty.<key>. */
export const DIFFICULTIES = Object.freeze([
  { key: 'trivial', modifier: 40 },
  { key: 'easy', modifier: 20 },
  { key: 'routine', modifier: 10 },
  { key: 'standard', modifier: 0 },
  { key: 'challenging', modifier: -10 },
  { key: 'hard', modifier: -20 },
  { key: 'veryHard', modifier: -30 },
  { key: 'heroic', modifier: -40 },
]);

/** Attributes whose tests count as physical for Bloodied and Overloaded. */
export const PHYSICAL_ATTRIBUTES = Object.freeze(['str', 'agi', 'tou']);

/**
 * @typedef {object} Modifier
 * @property {string} key - What it comes from, labelled as SYNTERRA.Modifier.<key>.
 * @property {number} value - The modifier.
 */

/**
 * @typedef {object} StandingPenalties
 * @property {number} [strain] - Strain over the threshold (every test).
 * @property {number} [fatigue] - Fatigue (every test).
 * @property {number} [bloodied] - Bloodied (physical tests).
 * @property {number} [encumbranceAgility] - Burdened (Agility-based tests).
 * @property {number} [encumbrancePhysical] - Overloaded or worse (physical tests).
 */

/**
 * The modifiers a character carries into every test from their own state (Chapters 7, 8, 9 and 15), listed
 * separately so the chat card can show where each came from. Zero modifiers are left out.
 *
 * @param {string} attribute - The test's governing attribute.
 * @param {StandingPenalties} penalties - The actor's prepared penalties.
 * @returns {Modifier[]} The modifiers that apply.
 */
export function standingModifiers(attribute, penalties) {
  const physical = PHYSICAL_ATTRIBUTES.includes(attribute);
  /** @type {Modifier[]} */
  const list = [
    { key: 'strain', value: penalties.strain ?? 0 },
    { key: 'fatigue', value: penalties.fatigue ?? 0 },
    { key: 'bloodied', value: physical ? (penalties.bloodied ?? 0) : 0 },
    { key: 'burdened', value: attribute === 'agi' ? (penalties.encumbranceAgility ?? 0) : 0 },
    { key: 'overloaded', value: physical ? (penalties.encumbrancePhysical ?? 0) : 0 },
  ];
  return list.filter((modifier) => modifier.value !== 0);
}

/**
 * @typedef {object} SkillUse
 * @property {boolean} allowed - Whether the test can be made at all.
 * @property {number} rating - The rating to test against.
 * @property {'trained' | 'untrained' | 'improvised'} mode - How the skill is being used.
 * @property {string | null} reason - Why it can't be used, as a SYNTERRA.Test.<reason> key.
 */

/**
 * How a character can use a skill (Chapter 2). Owned skills use their rating. Unowned skills from the character's
 * Era or Universal use half the attribute, unless they're starred. Anything else can only be Improvised with INT.
 *
 * @param {object} input - The skill and the character.
 * @param {boolean} input.owned - Whether the character has the skill.
 * @param {number} input.rating - The owned skill's rating.
 * @param {number} input.attribute - The governing attribute's value.
 * @param {number} input.intellect - INT, for Improvising.
 * @param {boolean} input.starred - Whether the skill can't be used untrained.
 * @param {boolean} input.sameEra - Whether the skill is Universal or from the character's Origin Era.
 * @param {boolean} [input.jackOfAllWorlds=false] - Improvise at −20 instead of −40.
 * @returns {SkillUse} How the test is made.
 */
export function skillUse({ owned, rating, attribute, intellect, starred, sameEra, jackOfAllWorlds = false }) {
  if (owned) return { allowed: true, rating, mode: 'trained', reason: null };
  if (sameEra && !starred)
    return { allowed: true, rating: untrainedRating(attribute), mode: 'untrained', reason: null };
  if (sameEra && starred) return { allowed: false, rating: 0, mode: 'untrained', reason: 'StarredUntrained' };
  const penalty = jackOfAllWorlds ? IMPROVISE_PENALTY_JACK : IMPROVISE_PENALTY;
  return { allowed: true, rating: intellect + penalty, mode: 'improvised', reason: null };
}
