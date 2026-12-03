// @ts-check
// Schema pieces that characters and NPCs share: Origin Era, money, Mana Reserve and the Drift.

import { CURRENCIES, ECHO_TYPES, ERAS } from '../../constants.js';
import { manaReserveMax } from '../../helpers/derived.js';
import { choiceField, intField } from '../fields/common.js';

const fields = foundry.data.fields;

/**
 * Money in each Era's currency. Marks move in quarters, dollars in cents, credits in whole numbers.
 *
 * @returns {foundry.data.fields.SchemaField} The money field.
 */
export function moneyField() {
  const steps = { marks: 0.25, dollars: 0.01, credits: 1 };
  return new fields.SchemaField(
    Object.fromEntries(
      CURRENCIES.map((key) => [key, new fields.NumberField({ required: true, min: 0, step: steps[key], initial: 0 })]),
    ),
  );
}

/**
 * The Drift: which Earth the character is on, Echoes claimed, and whether they were left behind.
 *
 * @returns {foundry.data.fields.SchemaField} The drift field.
 */
export function driftField() {
  return new fields.SchemaField({
    currentEarth: new fields.DocumentUUIDField({ type: 'JournalEntryPage', nullable: true, initial: null }),
    echoes: new fields.ArrayField(
      new fields.SchemaField({
        type: choiceField(ECHO_TYPES, 'EchoType', 'record'),
        earth: new fields.StringField({ required: true, blank: true }),
        note: new fields.StringField({ required: true, blank: true }),
        claimed: new fields.BooleanField({ initial: false }),
      }),
    ),
    echoLocked: new fields.BooleanField({ initial: false }),
    stranded: new fields.BooleanField({ initial: false }),
  });
}

/**
 * The common fields for anyone built with a Background.
 *
 * @returns {Record<string, foundry.data.fields.DataField>} Schema entries.
 */
export function personFields() {
  return {
    origin: new fields.SchemaField({
      earth: new fields.StringField({ required: true, blank: true }),
      era: choiceField(ERAS, 'Era', 'signal'),
    }),
    money: moneyField(),
    manaReserve: new fields.SchemaField({ value: intField(0) }),
    biography: new fields.HTMLField({ required: true, blank: true }),
  };
}

/**
 * Works out the Mana Reserve maximum from the actor's Mana Vessel Facets and keeps the current value inside it.
 *
 * @param {any} system - The actor's system data, with attributes already prepared.
 * @param {Iterable<any>} items - The actor's items.
 */
export function prepareManaReserve(system, items) {
  const vessels = [...items].filter((item) => item.type === 'facet' && item.system.key === 'mana-vessel');
  const forms = {
    reservoir: vessels.some((item) => item.system.choice === 'reservoir'),
    font: vessels.some((item) => item.system.choice === 'font'),
  };
  system.manaReserve.max = manaReserveMax(system.attributes.res.value ?? 0, forms);
  system.manaReserve.forms = forms;
}
