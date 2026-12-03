// @ts-check
// The Drift: the Window's Tells, Echo Chance, Echo-Locks and meeting alternate selves (Player's Handbook, Chapter 12;
// Game Master's Guide, Chapter 8). Pure functions.

import { ECHOES_FOR_SIGNATURE } from '../constants.js';

/** Seconds before the Seam opens at which each Tell begins (Chapter 12). */
export const TELL_THRESHOLDS = Object.freeze([
  { stage: 1, seconds: 24 * 3600 },
  { stage: 2, seconds: 3600 },
  { stage: 3, seconds: 600 },
  { stage: 4, seconds: 60 },
]);

/** Seconds before the Seam opens at which a Drift-Touched character feels the first Tell. */
export const DRIFT_TOUCHED_FIRST_TELL = 48 * 3600;

/**
 * The current Tell stage from the time left until the Seam opens. 0 = no Tell yet; 1 = static taste (24 hours);
 * 2 = ghost images (1 hour); 3 = shards glow, psionics +10 (10 minutes); 4 = the Seam is open (1 minute).
 *
 * Drift-Touched characters feel each Tell one stage earlier: the first Tell at 48 hours, Tell 2 at 24 hours and
 * Tell 3 at 1 hour. The opening of the Seam (stage 4) is seen by everyone at once.
 *
 * @param {number} secondsLeft - Seconds until the Seam opens. Negative means it has opened.
 * @param {boolean} [driftTouched=false] - Whether the character has the Drift-Touched Facet.
 * @returns {number} The stage, 0-4.
 */
export function tellStage(secondsLeft, driftTouched = false) {
  let stage = 0;
  for (const tell of TELL_THRESHOLDS) if (secondsLeft <= tell.seconds) stage = tell.stage;
  if (!driftTouched || stage >= 3) return stage;
  if (stage === 0) return secondsLeft <= DRIFT_TOUCHED_FIRST_TELL ? 1 : 0;
  return stage + 1;
}

/**
 * @typedef {object} EchoChanceInput
 * @property {string} originEra - The character's Origin Era.
 * @property {string[]} earthEras - The Earth's Eras.
 * @property {boolean} [historySimilar] - This Earth split off in a similar way to the Origin.
 * @property {boolean} [alternateSelf] - The character's alternate self lives here.
 * @property {boolean} [records] - The GM says this Earth has records of other worlds.
 * @property {boolean} [driftMarked] - The GM says this Earth is strongly marked by the Drift.
 * @property {boolean} [echoSeeker] - The Echo Seeker power succeeded.
 * @property {number} [echoCall=0] - Bonus from Echo Call (+30).
 */

/**
 * Echo Chance on an Earth (Chapter 12): 5% base, plus each modifier that applies.
 *
 * @param {EchoChanceInput} input - The character and the Earth.
 * @returns {number} Echo Chance in percent.
 */
export function echoChance({
  originEra,
  earthEras,
  historySimilar = false,
  alternateSelf = false,
  records = false,
  driftMarked = false,
  echoSeeker = false,
  echoCall = 0,
}) {
  let chance = 5;
  if (earthEras.includes(originEra)) chance += 10;
  if (historySimilar) chance += 10;
  if (alternateSelf) chance += 15;
  if (records) chance += 10;
  if (driftMarked) chance += 10;
  if (echoSeeker) chance += 20;
  return chance + echoCall;
}

/**
 * Modifier to the Echo-Lock's Resonance Theory test (Chapter 12): −40, and +10 for each Echo beyond five.
 *
 * @param {number} echoes - Echoes claimed.
 * @returns {number | null} The modifier, or null when there aren't enough Echoes yet.
 */
export function echoLockModifier(echoes) {
  if (echoes < ECHOES_FOR_SIGNATURE) return null;
  return -40 + 10 * (echoes - ECHOES_FOR_SIGNATURE);
}

/** Familiarity at which a Drifter stops testing Composure on meeting a double (Game Master's Guide, Chapter 8). */
export const FAMILIARITY_DOS = 10;

/**
 * @typedef {object} FamiliarityState
 * @property {number} bonus - Bonus DoS carried to the next Composure test against a double.
 * @property {number} totalDos - Familiarity: DoS built up toward 10.
 */

/**
 * Whether meeting a double still needs a Composure test. At 10 Familiarity the Drifter stops testing. (The double
 * always tests the first time it meets a Drifter version of itself; that's the NPC's test, not tracked here.)
 *
 * @param {FamiliarityState} state - The Drifter's Familiarity.
 * @returns {boolean} True when a test is needed.
 */
export function familiarityNeedsTest(state) {
  return state.totalDos < FAMILIARITY_DOS;
}

/**
 * Updates Familiarity after a Composure test on meeting a double. A success adds its DoS plus any bonus, and uses
 * the bonus up. A failure loses any old bonus, and its DoF become the new bonus.
 *
 * @param {FamiliarityState} state - Familiarity before the test.
 * @param {{success: boolean, dos: number, dof: number}} result - The Composure result.
 * @returns {FamiliarityState} The new state.
 */
export function updateFamiliarity(state, result) {
  if (result.success) return { bonus: 0, totalDos: state.totalDos + result.dos + state.bonus };
  return { bonus: result.dof, totalDos: state.totalDos };
}
