// @ts-check
// One Earth: its Eras, Local Laws, infrastructure, the Window and the GM's Echo modifiers (Chapters 9 and 12).

import { ERAS, LOCAL_LAW_RATINGS } from '../../constants.js';
import { tellStage } from '../../helpers/drift.js';
import { choiceField, intField } from '../fields/common.js';

const fields = foundry.data.fields;

/**
 * Data model for the `earth` journal page type. Pages are GM-owned; players see only the `known` values.
 */
export default class EarthData extends foundry.abstract.TypeDataModel {
  /** Field labels live in lang/en.json under SYNTERRA.Fields.FIELDS.<field>.label. */
  static LOCALIZATION_PREFIXES = ['SYNTERRA.Fields'];

  /** @override */
  static defineSchema() {
    const law = () => choiceField(LOCAL_LAW_RATINGS, 'LocalLaw', 'present');
    const knownLaw = () =>
      new fields.StringField({
        required: true,
        nullable: true,
        blank: false,
        choices: Object.fromEntries(LOCAL_LAW_RATINGS.map((key) => [key, `SYNTERRA.LocalLaw.${key}`])),
        initial: null,
      });
    return {
      eras: new fields.SetField(new fields.StringField({ required: true, choices: [...ERAS] }), {
        initial: ['signal'],
      }),
      mana: law(),
      psiField: law(),
      infrastructure: new fields.SchemaField({
        powerGrid: new fields.BooleanField({ initial: true }),
        network: new fields.BooleanField({ initial: false }),
        fuel: new fields.BooleanField({ initial: true }),
      }),
      divergence: new fields.HTMLField({ required: true, blank: true }),
      strangest: new fields.HTMLField({ required: true, blank: true }),
      window: new fields.SchemaField({
        opensAt: new fields.NumberField({ required: true, nullable: true, initial: null }),
        delayUses: intField(0),
      }),
      echo: new fields.SchemaField({
        historySimilar: new fields.BooleanField({ initial: false }),
        records: new fields.BooleanField({ initial: false }),
        driftMarked: new fields.BooleanField({ initial: false }),
      }),
      alternates: new fields.ArrayField(
        new fields.SchemaField({
          character: new fields.DocumentUUIDField({ type: 'Actor' }),
          npc: new fields.DocumentUUIDField({ type: 'Actor', nullable: true }),
        }),
      ),
      known: new fields.SchemaField({
        mana: knownLaw(),
        psiField: knownLaw(),
        window: new fields.BooleanField({ initial: false }),
      }),
      gmNotes: new fields.HTMLField({ required: true, blank: true }),
    };
  }

  /**
   * Whether this is a Mixed Era Earth.
   *
   * @returns {boolean} True when more than one Era is present.
   */
  get mixedEra() {
    return this.eras.size > 1;
  }

  /**
   * Seconds until the Seam opens, measured against a world time.
   *
   * @param {number} worldTime - Current world time in seconds (game.time.worldTime).
   * @returns {number | null} Seconds left, or null when the GM hasn't set the Window.
   */
  secondsLeft(worldTime) {
    return this.window.opensAt === null ? null : this.window.opensAt - worldTime;
  }

  /**
   * The current Tell stage, 0-4.
   *
   * @param {number} worldTime - Current world time in seconds.
   * @param {boolean} [driftTouched=false] - Whether the character has the Drift-Touched Facet.
   * @returns {number} The stage.
   */
  tellStage(worldTime, driftTouched = false) {
    const left = this.secondsLeft(worldTime);
    return left === null ? 0 : tellStage(left, driftTouched);
  }
}
