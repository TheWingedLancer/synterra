// @ts-check
// NPCs, built like characters (Game Master's Guide, Chapter 12). Frayed NPCs are rival Drifters (Chapter 14).

import { THREATS, THREAT_XP } from '../../constants.js';
import { choiceField, intField } from '../fields/common.js';
import LivingData from './living-data.js';
import { driftField, personFields, prepareManaReserve } from './person-fields.js';

const fields = foundry.data.fields;

/**
 * Data model for the `npc` actor type.
 */
export default class NpcData extends LivingData {
  /** @override */
  static defineSchema() {
    return {
      ...super.defineSchema(),
      ...personFields(),
      role: new fields.StringField({ required: true, blank: true }),
      threat: choiceField(THREATS, 'Threat', 'minor'),
      xpBudget: intField(0),
      wants: new fields.StringField({ required: true, blank: true }),
      frayed: new fields.BooleanField({ initial: false }),
      drift: driftField(),
    };
  }

  /**
   * The default XP budget for a threat level.
   *
   * @param {string} threat - The threat key.
   * @returns {number} XP.
   */
  static xpForThreat(threat) {
    return THREAT_XP[/** @type {keyof typeof THREAT_XP} */ (threat)] ?? 0;
  }

  /** @override */
  prepareDerivedData() {
    super.prepareDerivedData();
    prepareManaReserve(this, this.parent?.items ?? []);
  }
}
