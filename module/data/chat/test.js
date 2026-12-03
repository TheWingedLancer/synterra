// @ts-check
// Saved result of a test, so reactions, opposed results and damage read the same data on every client.

import { DAMAGE_TYPES } from '../../constants.js';
import { choiceField, intField, signedIntField } from '../fields/common.js';

const fields = foundry.data.fields;

/**
 * Data model for the `test` chat message type.
 */
export default class TestMessageData extends foundry.abstract.TypeDataModel {
  /** Field labels live in lang/en.json under SYNTERRA.Fields.FIELDS.<field>.label. */
  static LOCALIZATION_PREFIXES = ['SYNTERRA.Fields'];

  /** @override */
  static defineSchema() {
    const result = () =>
      new fields.SchemaField({
        roll: intField(1, { min: 1, max: 100 }),
        target: intField(5, { min: 5, max: 95 }),
        success: new fields.BooleanField({ initial: false }),
        dos: intField(0),
        dof: intField(0),
        critical: new fields.BooleanField({ initial: false }),
        fumble: new fields.BooleanField({ initial: false }),
        doubles: new fields.BooleanField({ initial: false }),
      });
    return {
      actor: new fields.DocumentUUIDField({ type: 'Actor', nullable: true }),
      item: new fields.DocumentUUIDField({ type: 'Item', nullable: true }),
      skill: new fields.StringField({ required: true, blank: true }),
      difficulty: signedIntField(0),
      modifiers: new fields.ArrayField(
        new fields.SchemaField({
          label: new fields.StringField({ required: true, blank: false }),
          value: signedIntField(0),
        }),
      ),
      result: result(),
      anchorUses: new fields.ArrayField(choiceField(['flip', 'reroll', 'dos'], 'AnchorUse', 'flip')),
      label: new fields.StringField({ required: true, blank: true }),
      attribute: new fields.StringField({ required: true, blank: true }),
      mode: choiceField(['trained', 'untrained', 'improvised', 'attribute'], 'TestMode', 'trained'),
      rating: signedIntField(0),
      attack: new fields.SchemaField({
        mode: choiceField(['none', 'single', 'area'], 'AttackMode', 'none'),
        defense: choiceField(['parry', 'dodge', 'dive', 'none'], 'Defense', 'dodge'),
        targets: new fields.ArrayField(new fields.DocumentUUIDField({ type: 'Actor' })),
        damage: new fields.StringField({ required: true, blank: true }),
        damageType: choiceField(DAMAGE_TYPES, 'DamageType', 'kinetic'),
        ap: intField(0),
        armorFactor: new fields.NumberField({ required: true, min: 0, max: 1, initial: 1 }),
        damageBonus: intField(0),
        rider: new fields.StringField({ required: true, blank: true }),
        riderMinDos: intField(0),
      }),
      cast: new fields.SchemaField({
        kind: choiceField(['none', 'spell', 'power'], 'CastKind', 'none'),
        strain: intField(0),
        manaReserveCost: intField(0),
        localLaw: new fields.StringField({ required: true, blank: true }),
        backlash: new fields.BooleanField({ initial: false }),
        feedbackDice: intField(0),
      }),
      reactions: new fields.ArrayField(
        new fields.SchemaField({
          actor: new fields.DocumentUUIDField({ type: 'Actor' }),
          type: choiceField(['parry', 'dodge', 'dive', 'resist', 'none'], 'Reaction', 'dodge'),
          result: result(),
        }),
      ),
    };
  }
}
