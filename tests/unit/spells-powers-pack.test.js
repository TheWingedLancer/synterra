// Checks the Spells and Powers compendium source in packs/_source/spells-powers/ against the Handbook's Chapter 11
// structure: every Tradition and Discipline has four Chains of four Tiers.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { DAMAGE_TYPES } from '../../module/constants.js';

const DIR = 'packs/_source/spells-powers';
const files = readdirSync(DIR).filter((name) => name.endsWith('.yml'));
const docs = files.map((name) => ({ file: name, doc: parse(readFileSync(path.join(DIR, name), 'utf8')) }));
const folders = docs.filter(({ doc }) => doc._key.startsWith('!folders!')).map(({ doc }) => doc);
const items = docs.filter(({ doc }) => doc._key.startsWith('!items!'));
const skills = readdirSync('packs/_source/skills')
  .filter((name) => !name.startsWith('_folder'))
  .map((name) => parse(readFileSync(path.join('packs/_source/skills', name), 'utf8')));
const skillKeys = new Set(skills.map((doc) => doc.system.key));
const owner = (doc) => doc.system.tradition ?? doc.system.discipline;
const OWNERS = [
  'elemental',
  'hermetic',
  'shamanic',
  'theurgy',
  'runic',
  'unbound',
  'telepathy',
  'telekinesis',
  'clairsentience',
  'biokinesis',
  'energetics',
  'driftcraft',
  'open-mind',
];

describe('Spells and Powers compendium source', () => {
  it('holds 16 entries, four Chains of four Tiers, for each Tradition and Discipline', () => {
    expect(items).toHaveLength(OWNERS.length * 16);
    for (const key of OWNERS) {
      const list = items.map(({ doc }) => doc).filter((doc) => owner(doc) === key);
      expect(list).toHaveLength(16);
      const chains = new Set(list.map((doc) => doc.system.chain));
      expect(chains.size).toBe(4);
      for (const chain of chains) {
        expect(
          list
            .filter((doc) => doc.system.chain === chain)
            .map((doc) => doc.system.tier)
            .sort(),
        ).toEqual([1, 2, 3, 4]);
      }
    }
  });

  it('uses Traditions and Disciplines that exist in the Skills pack, or the shared Unbound and Open Mind', () => {
    for (const { doc } of items) {
      const key = owner(doc);
      if (key === 'unbound' || key === 'open-mind') continue;
      expect(skillKeys).toContain(key);
      expect(doc.type).toBe(doc.system.tradition ? 'spell' : 'power');
    }
  });

  it('gives each document a unique id and key, with files named after the key', () => {
    const ids = new Set();
    const keys = new Set();
    for (const { file, doc } of docs) {
      ids.add(doc._id);
      if (doc._key.startsWith('!items!')) {
        expect(doc._key).toBe(`!items!${doc._id}`);
        expect(file).toBe(`${doc.system.key}.yml`);
        keys.add(doc.system.key);
      }
    }
    expect(ids.size).toBe(docs.length);
    expect(keys.size).toBe(items.length);
  });

  it('files every entry in its Tradition or Discipline folder', () => {
    const byId = Object.fromEntries(folders.map((folder) => [folder._id, folder]));
    for (const { doc } of items) expect(byId[doc.folder]).toBeDefined();
    expect(folders).toHaveLength(OWNERS.length + 2);
  });

  it('gives attack spells and powers a damage roll and a valid damage type', () => {
    const attacks = items.map(({ doc }) => doc).filter((doc) => doc.system.attack.mode !== 'none');
    expect(attacks.map((doc) => doc.name)).toEqual(
      expect.arrayContaining(['Firebolt', 'Lightning Lash', 'Inferno', 'Crush', 'Pyrokinesis', 'Light Lance']),
    );
    for (const doc of attacks) {
      expect(doc.system.attack.damage).toMatch(/^\d+d\d+$/);
      expect(DAMAGE_TYPES).toContain(doc.system.attack.damageType);
    }
  });
});
