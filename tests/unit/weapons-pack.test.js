// Checks the Weapons compendium source in packs/_source/weapons/ against the data model and the Skills pack.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { AMMO_KINDS, DAMAGE_TYPES, ELEMENTAL_CELLS, ITEM_ERAS } from '../../module/constants.js';

const load = (dir) =>
  readdirSync(dir)
    .filter((name) => name.endsWith('.yml') && !name.startsWith('_folder'))
    .map((name) => ({ file: name, doc: parse(readFileSync(path.join(dir, name), 'utf8')) }));

const items = load('packs/_source/weapons');
const weapons = items.filter(({ doc }) => doc.type === 'weapon').map(({ doc }) => doc);
const gear = items.filter(({ doc }) => doc.type === 'gear').map(({ doc }) => doc);
const skillKeys = new Set(load('packs/_source/skills').map(({ doc }) => doc.system.key));
const PROPERTIES = [
  'concealable',
  'burst',
  'braceable',
  'thrown',
  'setsFires',
  'silent',
  'parryBonus',
  'damageBonus',
  'area',
];

describe('Weapons compendium source', () => {
  it('holds the Handbook weapon table, the Aspect pistols, ammunition and the five elemental cells', () => {
    expect(weapons).toHaveLength(30);
    expect(gear).toHaveLength(11);
    expect(gear.filter((doc) => doc.system.cellType).map((doc) => doc.system.cellType)).toEqual(
      expect.arrayContaining([...ELEMENTAL_CELLS]),
    );
  });

  it('gives each document a unique id matching its key, and names files after item keys', () => {
    const ids = new Set();
    for (const { file, doc } of items) {
      expect(doc._id).toMatch(/^[A-Za-z0-9]{16}$/);
      expect(doc._key).toBe(`!items!${doc._id}`);
      expect(file).toBe(`${doc.system.key}.yml`);
      ids.add(doc._id);
    }
    expect(ids.size).toBe(items.length);
  });

  it('uses skills that exist in the Skills pack, and valid Eras, damage types and properties', () => {
    for (const doc of weapons) {
      expect(skillKeys).toContain(doc.system.skill);
      expect(ITEM_ERAS).toContain(doc.system.era);
      expect(DAMAGE_TYPES).toContain(doc.system.damageType);
      expect(doc.system.damage).toMatch(/^\d+d\d+(\+\d+)?$/);
      for (const property of doc.system.properties) expect(PROPERTIES).toContain(property);
    }
  });

  it('marks ranged weapons with both ranges and melee weapons with none', () => {
    for (const doc of weapons) {
      const { short, long } = doc.system.range;
      expect(short === null).toBe(long === null);
      if (short !== null) expect(long).toBeGreaterThan(short);
    }
  });

  it('flags restricted and military weapons', () => {
    const restricted = weapons.filter((doc) => doc.system.restricted).map((doc) => doc.name);
    expect(restricted).toEqual(
      expect.arrayContaining(['Submachine gun', 'Assault rifle', 'Frag grenade', 'Plasma rifle', 'Rail rifle']),
    );
  });

  it('gives the Aspect hand cannon its −10 to resist cell effects', () => {
    expect(weapons.find((doc) => doc.system.key === 'aspect-hand-cannon').system.resistPenalty).toBe(-10);
  });

  it('gives every weapon that takes ammo a matching ammo item, and the magazine sizes from the rules', () => {
    const ammoKinds = new Set(gear.map((doc) => doc.system.ammoKind));
    for (const doc of weapons) {
      if (doc.system.ammo.kind === null) continue;
      expect(AMMO_KINDS).toContain(doc.system.ammo.kind);
      expect(ammoKinds).toContain(doc.system.ammo.kind);
    }
    for (const doc of gear) expect(doc.system.uses.max).toBeGreaterThan(0);
    const capacity = (key) => weapons.find((doc) => doc.system.key === key).system.ammo.capacity;
    expect(capacity('shotgun')).toBe(5);
    expect(capacity('submachine-gun')).toBe(30);
    expect(capacity('assault-rifle')).toBe(30);
    expect(capacity('sniper-rifle')).toBe(5);
  });
});
