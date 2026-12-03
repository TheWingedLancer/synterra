// @ts-check
// Skills, Traditions, Disciplines and languages (Player's Handbook, Chapters 5, 9, 10 and 13).

import { ATTRIBUTES, MAX_TRAINING, SKILL_CATEGORIES, SKILL_ERAS } from '../../constants.js';
import { ADAPTED_PENALTY } from '../../helpers/advancement.js';
import { untrainedRating } from '../../helpers/tests.js';
import { choiceField, intField } from '../fields/common.js';
import ItemData from './base-item.js';

const fields = foundry.data.fields;

/**
 * Data model for the `skill` item type. A skill item on an actor means the skill is trained or unlocked; skills the
 * actor doesn't own are read from the Skills compendium by key.
 */
export default class SkillData extends ItemData {
  /** @override */
  static defineSchema() {
    return {
      ...super.defineSchema(),
      category: choiceField(SKILL_CATEGORIES, 'SkillCategory', 'general'),
      era: choiceField(SKILL_ERAS, 'SkillEra', 'universal'),
      attribute: choiceField(ATTRIBUTES, 'Attribute', 'agi'),
      starred: new fields.BooleanField({ initial: false }),
      specialty: new fields.StringField({ required: true, blank: true }),
      training: intField(0, { min: 0, max: MAX_TRAINING }),
      adaptedSessions: intField(0, { min: 0, max: 3 }),
      learningTick: new fields.BooleanField({ initial: false }),
    };
  }

  /**
   * Works out the skill's rating from the owner's attribute, training, effect bonuses and the Adapted penalty.
   *
   * @override
   * @param {any} actorSystem - The owning actor's system data.
   */
  prepareActorDerived(actorSystem) {
    const attribute = actorSystem.attributes?.[this.attribute]?.value ?? 0;
    const bonus =
      (actorSystem.bonuses?.skills?.[this.key] ?? 0) + (actorSystem.bonuses?.attributeSkills?.[this.attribute] ?? 0);
    const adapted = this.adaptedSessions > 0 ? ADAPTED_PENALTY : 0;
    this.rating = attribute + this.training + bonus + adapted;
    this.untrainedRating = untrainedRating(attribute);
    this.isSignature = actorSystem.signatureSkill === this.parent?.id;
  }
}
