// @ts-check
// XP costs (Player's Handbook, Chapter 13). Pure functions.

import { ERA_STEP, MAX_ATTRIBUTE_ADVANCES, MAX_TRAINING } from '../constants.js';

/**
 * XP cost of raising training by +1 from its current value: 2 XP from +0 to +9, rising by 1 every 10 points.
 *
 * @param {number} current - Current training, 0-69.
 * @returns {number} XP for the next +1.
 */
export function costOfNextPoint(current) {
  if (current < 0 || current >= MAX_TRAINING) throw new RangeError(`Training can't rise from ${current}`);
  return Math.floor(current / 10) + 2;
}

/**
 * Total XP to raise training from one value to another.
 *
 * @param {number} from - Current training.
 * @param {number} to - Target training, up to +70.
 * @returns {number} Total XP.
 */
export function trainingCost(from, to) {
  if (to > MAX_TRAINING) throw new RangeError(`Training tops out at +${MAX_TRAINING}`);
  let total = 0;
  for (let value = from; value < to; value += 1) total += costOfNextPoint(value);
  return total;
}

/**
 * @typedef {object} UnlockCost
 * @property {number} xp - XP to unlock the skill at +0.
 * @property {boolean} adapted - Whether the skill starts Adapted (−10 for 3 sessions).
 */

/**
 * XP to unlock a skill (Chapter 13), by how many Era steps it sits from the character's Origin Era. Universal skills
 * count as the same Era. Quick Study takes 5 off (minimum 5); Polyglot halves the cost of languages.
 *
 * @param {'iron' | 'signal' | 'lattice'} originEra - The character's Origin Era.
 * @param {'universal' | 'iron' | 'signal' | 'lattice'} skillEra - The skill's Era.
 * @param {{quickStudy?: boolean, polyglot?: boolean, language?: boolean}} [options] - Facets and skill category.
 * @returns {UnlockCost} The cost.
 */
export function unlockCost(originEra, skillEra, { quickStudy = false, polyglot = false, language = false } = {}) {
  const distance = skillEra === 'universal' ? 0 : Math.abs(ERA_STEP[originEra] - ERA_STEP[skillEra]);
  let xp = [5, 10, 20][distance];
  if (language && polyglot) xp = Math.ceil(xp / 2);
  if (quickStudy) xp = Math.max(5, xp - 5);
  return { xp, adapted: distance === 2 };
}

/**
 * XP for the next +1 to an attribute: 15 XP for the first five advances, 20 XP for the sixth to tenth.
 *
 * @param {number} advances - Advances already bought (0-9).
 * @returns {number} XP for the next advance.
 */
export function attributeAdvanceCost(advances) {
  if (advances < 0 || advances >= MAX_ATTRIBUTE_ADVANCES) throw new RangeError(`No advance after ${advances}`);
  return advances < 5 ? 15 : 20;
}

/** XP for a new Facet after creation (Chapter 6). */
export const FACET_XP = 15;

/** Sessions a skill stays Adapted after an Iron-to-Lattice unlock. */
export const ADAPTED_SESSIONS = 3;

/** Penalty to an Adapted skill. */
export const ADAPTED_PENALTY = -10;

/**
 * Optional learning by doing (Chapter 13): at the end of the session, a ticked skill gains +2 training if the d100
 * roll is over its current rating.
 *
 * @param {number} roll - The end-of-session d100.
 * @param {number} rating - The skill's current rating.
 * @returns {number} Training gained: 2 or 0.
 */
export function learningByDoing(roll, rating) {
  return roll > rating ? 2 : 0;
}

/**
 * Whether a character meets a Facet's prerequisites. Prerequisites that share a `group` are alternatives (any one
 * will do, as in "AGI 35 or Acrobatics +20"); every group, and every ungrouped prerequisite, must be met.
 *
 * @param {{type: 'attribute' | 'skill', key: string, min: number, group?: string}[]} prerequisites - The Facet's list.
 * @param {(key: string) => number} attribute - An attribute's current value.
 * @param {(key: string) => number | null} training - A skill's training, or null if the character lacks it.
 * @returns {boolean} True when all are met.
 */
export function prerequisitesMet(prerequisites, attribute, training) {
  const groups = new Map();
  prerequisites.forEach((requirement, index) => {
    const id = requirement.group || `#${index}`;
    groups.set(id, [...(groups.get(id) ?? []), requirement]);
  });
  const met = (requirement) =>
    requirement.type === 'attribute'
      ? attribute(requirement.key) >= requirement.min
      : (training(requirement.key) ?? -1) >= requirement.min;
  return [...groups.values()].every((options) => options.some(met));
}
