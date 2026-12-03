// @ts-check
// Weapons, armor, gear, containers and cyberware (Player's Handbook, Chapters 7 and 17).

import { AMMO_KINDS, CYBERWARE_POWER, DAMAGE_TYPES, ELEMENTAL_CELLS } from '../../constants.js';
import { armorValuesField, choiceField, intField } from '../fields/common.js';
import PhysicalData from './physical-data.js';

const fields = foundry.data.fields;

/** Ammo kinds written as free text before 0.4.0. */
const LEGACY_AMMO_KINDS = {
  '': null,
  firearm: 'magazine',
  'power pack': 'powerPack',
  'elemental cell': 'elementalCell',
};

/**
 * An optional ammo kind, labelled as SYNTERRA.AmmoKind.<key>.
 *
 * @returns {foundry.data.fields.StringField} The field.
 */
function ammoKindField() {
  return new fields.StringField({
    required: true,
    nullable: true,
    blank: false,
    choices: Object.fromEntries(AMMO_KINDS.map((key) => [key, `SYNTERRA.AmmoKind.${key}`])),
    initial: null,
  });
}

/** Weapon properties, labelled as SYNTERRA.WeaponProperty.<key>. `damageBonus` adds the wielder's Damage Bonus to a
 * ranged weapon (a longbow); melee and thrown weapons always add it. */
const WEAPON_PROPERTIES = Object.fromEntries(
  ['concealable', 'burst', 'braceable', 'thrown', 'setsFires', 'silent', 'parryBonus', 'damageBonus', 'area'].map(
    (key) => [key, `SYNTERRA.WeaponProperty.${key}`],
  ),
);

/**
 * Data model for the `weapon` item type, including natural weapons and Aspect pistols.
 */
export class WeaponData extends PhysicalData {
  /** @override */
  static defineSchema() {
    return {
      ...super.defineSchema(),
      skill: new fields.StringField({ required: true, blank: true }),
      damage: new fields.StringField({ required: true, blank: true, initial: '1d6' }),
      damageType: choiceField(DAMAGE_TYPES, 'DamageType', 'kinetic'),
      ap: intField(0),
      range: new fields.SchemaField({
        short: intField(null, { nullable: true }),
        long: intField(null, { nullable: true }),
      }),
      reach: intField(1),
      hands: intField(1, { min: 0, max: 2 }),
      natural: new fields.BooleanField({ initial: false }),
      ammo: new fields.SchemaField({
        kind: ammoKindField(),
        itemId: new fields.StringField({ required: true, nullable: true, blank: false, initial: null }),
        capacity: intField(0),
        loaded: intField(0),
        perShot: intField(1),
        reloadActions: intField(0),
      }),
      loadedCell: new fields.StringField({
        required: true,
        nullable: true,
        blank: false,
        choices: Object.fromEntries(ELEMENTAL_CELLS.map((key) => [key, `SYNTERRA.Cell.${key}`])),
        initial: null,
      }),
      resistPenalty: new fields.NumberField({ required: true, integer: true, max: 0, initial: 0 }),
      properties: new fields.SetField(new fields.StringField({ required: true, choices: WEAPON_PROPERTIES })),
    };
  }

  /**
   * Converts ammo kinds written as free text before 0.4.0 ("firearm", "power pack", "elemental cell") to keys.
   *
   * @override
   */
  static migrateData(source) {
    const kind = source.ammo?.kind;
    if (typeof kind === 'string' && !AMMO_KINDS.includes(kind)) {
      source.ammo.kind = LEGACY_AMMO_KINDS[kind] ?? null;
      if (source.ammo.kind === 'magazine' && source.key === 'shotgun') source.ammo.kind = 'shells';
    }
    return super.migrateData(source);
  }

  /**
   * Whether this is a ranged weapon.
   *
   * @returns {boolean} True when it has a range.
   */
  get ranged() {
    return this.range.short !== null;
  }
}

/**
 * Data model for the `armor` item type, including barding.
 */
export class ArmorData extends PhysicalData {
  /** @override */
  static defineSchema() {
    return {
      ...super.defineSchema(),
      class: choiceField(['light', 'medium', 'heavy'], 'ArmorClass', 'light'),
      coverage: new fields.ArrayField(
        new fields.StringField({ required: true, choices: ['head', 'arms', 'torso', 'legs', 'all'] }),
        { initial: ['torso'] },
      ),
      values: armorValuesField(),
      encUnpowered: intField(null, { nullable: true }),
      skillPenalties: new fields.ArrayField(
        new fields.SchemaField({
          target: new fields.StringField({ required: true, blank: false }),
          value: new fields.NumberField({ required: true, integer: true, max: 0, initial: 0 }),
        }),
      ),
      requiresSkill: new fields.StringField({ required: true, blank: true }),
      barding: new fields.BooleanField({ initial: false }),
    };
  }

  /**
   * Worn Enc, using the unpowered value for powered armor that has run out of charge.
   *
   * @override
   */
  get encumbranceEntry() {
    const entry = super.encumbranceEntry;
    if (this.encUnpowered !== null && !this.powered) entry.enc = this.encUnpowered;
    return entry;
  }
}

/**
 * Data model for the `gear` item type, including elemental cells.
 */
export class GearData extends PhysicalData {
  /** @override */
  static defineSchema() {
    return {
      ...super.defineSchema(),
      uses: new fields.SchemaField({
        value: intField(null, { nullable: true }),
        max: intField(null, { nullable: true }),
      }),
      toolFor: new fields.SchemaField({
        skill: new fields.StringField({ required: true, blank: true }),
        penaltyWithout: new fields.NumberField({ required: true, integer: true, max: 0, initial: 0 }),
      }),
      ammoKind: ammoKindField(),
      cellType: new fields.StringField({
        required: true,
        nullable: true,
        blank: false,
        choices: Object.fromEntries(ELEMENTAL_CELLS.map((key) => [key, `SYNTERRA.Cell.${key}`])),
        initial: null,
      }),
    };
  }
}

/**
 * Data model for the `container` item type.
 */
export class ContainerData extends PhysicalData {
  /** @override */
  static defineSchema() {
    return {
      ...super.defineSchema(),
      capacity: intField(4),
      accepts: choiceField(['any', 'ammo', 'smallOnly'], 'ContainerAccepts', 'any'),
      mountedOnly: new fields.BooleanField({ initial: false }),
    };
  }

  /**
   * Works out how much of the container's capacity is used.
   *
   * @override
   */
  prepareActorDerived() {
    const items = [...(this.parent?.actor?.items ?? [])];
    this.used = items
      .filter((item) => item.system.containerId === this.parent?.id)
      .reduce((sum, item) => sum + item.system.enc * item.system.quantity, 0);
  }
}

/**
 * Data model for the `cyberware` item type.
 */
export class CyberwareData extends PhysicalData {
  /** @override */
  static defineSchema() {
    return {
      ...super.defineSchema(),
      integration: intField(1, { min: 1, max: 3 }),
      implantPower: choiceField(CYBERWARE_POWER, 'CyberwarePower', 'bio'),
      location: new fields.StringField({ required: true, blank: true }),
      installed: new fields.BooleanField({ initial: false }),
      recoveringUntil: new fields.NumberField({ required: true, nullable: true, initial: null }),
    };
  }

  /** Installed implants have no Enc; they're part of the body. */
  get encumbranceEntry() {
    const entry = super.encumbranceEntry;
    if (this.installed) entry.enc = 0;
    return entry;
  }
}
