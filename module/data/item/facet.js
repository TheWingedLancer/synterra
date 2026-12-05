// @ts-check
// Facets (Player's Handbook, Chapter 6) and creature traits (Bestiary, Chapter 1).

import { choiceField, intField } from '../fields/common.js';
import { prerequisitesMet } from '../../helpers/advancement.js';
import ItemData from './base-item.js';

const fields = foundry.data.fields;

/**
 * Data model for the `facet` item type.
 */
export class FacetData extends ItemData {
  /** @override */
  static defineSchema() {
    return {
      ...super.defineSchema(),
      prerequisites: new fields.ArrayField(
        new fields.SchemaField({
          type: choiceField(['attribute', 'skill'], 'PrerequisiteType', 'attribute'),
          key: new fields.StringField({ required: true, blank: false }),
          min: intField(0),
          group: new fields.StringField({ required: true, blank: true }),
        }),
      ),
      timesTaken: intField(1, { min: 1 }),
      maxTimes: intField(1, { min: 1 }),
      choice: new fields.StringField({ required: true, blank: true }),
    };
  }

  /**
   * Checks the prerequisites against the owner: attribute values, or skill training.
   *
   * @override
   * @param {any} actorSystem - The owning actor's system data.
   */
  prepareActorDerived(actorSystem) {
    const skills = [...(this.parent?.actor?.items ?? [])].filter((item) => item.type === 'skill');
    this.prerequisitesMet = prerequisitesMet(
      this.prerequisites,
      (key) => actorSystem.attributes?.[key]?.value ?? 0,
      (key) => skills.find((skill) => skill.system.key === key)?.system.training ?? null,
    );
  }
}

/**
 * Data model for the `trait` item type: rules a creature's nature bends.
 */
export class TraitData extends ItemData {
  /** @override */
  static defineSchema() {
    return {
      ...super.defineSchema(),
      value: intField(null, { nullable: true }),
      detail: new fields.StringField({ required: true, blank: true }),
    };
  }
}
