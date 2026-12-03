// @ts-check
// Animals, monsters and machines (Bestiary, Chapter 1).

import { THREATS } from '../../constants.js';
import { armorValuesField, choiceField, intField } from '../fields/common.js';
import LivingData from './living-data.js';

const fields = foundry.data.fields;

/**
 * Data model for the `creature` actor type.
 */
export default class CreatureData extends LivingData {
  /** @override */
  static defineSchema() {
    const base = super.defineSchema();
    const speed = () => intField(null, { min: 0, nullable: true });
    return {
      ...base,
      kind: new fields.StringField({ required: true, blank: true }),
      threat: choiceField(THREATS, 'Threat', 'minor'),
      behavior: new fields.HTMLField({ required: true, blank: true }),
      movement: new fields.SchemaField({
        mode: choiceField(['person', 'animal', 'fixed'], 'MovementMode', 'animal'),
        walk: speed(),
        fly: speed(),
        swim: speed(),
        climb: speed(),
        burrow: speed(),
      }),
      natural: armorValuesField(),
      mount: new fields.SchemaField({
        speed: intField(null, { min: 1, max: 9, nullable: true }),
        handling: new fields.NumberField({ required: true, nullable: true, integer: true, initial: null }),
      }),
    };
  }

  /** @override */
  get movementMode() {
    return this.movement.mode;
  }

  /** @override */
  get naturalArmor() {
    return this.natural;
  }

  /** @override */
  prepareDerivedData() {
    super.prepareDerivedData();
    const traits = [...(this.parent?.items ?? [])].filter((item) => item.type === 'trait');
    this.swarm = traits.some((item) => item.system.key === 'swarm');
    this.machine = traits.some((item) => item.system.key === 'machine');
    this.sapient = traits.some((item) => item.system.key === 'sapient');
  }
}
