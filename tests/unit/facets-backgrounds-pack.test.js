// Checks the Facets and Backgrounds compendium sources against the Handbook (Chapters 4 and 6) and the Skills pack.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { ATTRIBUTES, ERAS } from '../../module/constants.js';
import { prerequisitesMet } from '../../module/helpers/advancement.js';

const load = (pack) =>
  readdirSync(path.join('packs/_source', pack))
    .filter((name) => name.endsWith('.yml'))
    .map((name) => ({ file: name, doc: parse(readFileSync(path.join('packs/_source', pack, name), 'utf8')) }));
const items = (pack) => load(pack).filter(({ doc }) => doc._key.startsWith('!items!'));
const skillKeys = new Set(items('skills').map(({ doc }) => doc.system.key));
const facets = items('facets').map(({ doc }) => doc);
const backgrounds = items('backgrounds').map(({ doc }) => doc);
const byKey = Object.fromEntries([...facets, ...backgrounds].map((doc) => [doc.system.key, doc]));

describe('Facets compendium source', () => {
  it('holds the 28 Chapter 6 Facets, sorted alphabetically, with files named after their keys', () => {
    expect(facets).toHaveLength(28);
    for (const { file, doc } of items('facets')) expect(file).toBe(`${doc.system.key}.yml`);
    const names = [...facets].sort((a, b) => a.sort - b.sort).map((doc) => doc.name.toLowerCase());
    expect(names).toEqual([...names].sort());
  });

  it('only names attributes and skills that exist', () => {
    for (const doc of facets) {
      for (const requirement of doc.system.prerequisites) {
        if (requirement.type === 'attribute') expect(ATTRIBUTES).toContain(requirement.key);
        else expect(skillKeys).toContain(requirement.key);
      }
    }
  });

  it('uses the keys the rules engine looks for', () => {
    for (const key of ['jack-of-all-worlds', 'mana-vessel', 'armor-drilled', 'drift-touched'])
      expect(byKey[key]).toBeDefined();
    expect(byKey['armor-drilled'].system.maxTimes).toBe(2);
    expect(byKey['crowd-fighter'].system.maxTimes).toBe(3);
  });

  it('reads either/or prerequisites correctly', () => {
    const check = (key, attrs, skills) =>
      prerequisitesMet(
        byKey[key].system.prerequisites,
        (k) => attrs[k] ?? 0,
        (k) => skills[k] ?? null,
      );
    expect(check('kip-up', { agi: 20 }, { acrobatics: 20 })).toBe(true);
    expect(check('kip-up', { agi: 20 }, {})).toBe(false);
    expect(check('mana-vessel', { res: 35 }, { runic: 15 })).toBe(true);
    expect(check('mana-vessel', { res: 35 }, {})).toBe(false);
    expect(check('marksman', { agi: 30 }, { archery: 20 })).toBe(true);
  });
});

describe('Backgrounds compendium source', () => {
  it('holds four Upbringings and ten Careers (one of them Military) for each Era', () => {
    for (const era of ERAS) {
      const ofEra = backgrounds.filter((doc) => doc.system.era === era);
      expect(ofEra.filter((doc) => doc.type === 'upbringing')).toHaveLength(4);
      expect(ofEra.filter((doc) => doc.type === 'career')).toHaveLength(10);
      expect(ofEra.filter((doc) => doc.system.military)).toHaveLength(1);
    }
  });

  it('gives Upbringings four skills and Careers six, all real (or a choice of real skills)', () => {
    const real = (entry) => entry.split('|').every((key) => skillKeys.has(key));
    for (const doc of backgrounds) {
      if (doc.type === 'upbringing') expect(doc.system.skills).toHaveLength(4);
      else if (doc.system.military) {
        expect(doc.system.skills).toEqual(['martial-arts']);
        for (const specialty of doc.system.specialties) {
          expect(specialty.skills).toHaveLength(6);
          expect(specialty.skills.every(real)).toBe(true);
        }
      } else expect(doc.system.skills).toHaveLength(6);
      expect(doc.system.skills.every(real)).toBe(true);
    }
  });

  it('files each background under its Era and type folder', () => {
    const folders = Object.fromEntries(
      load('backgrounds')
        .filter(({ doc }) => doc._key.startsWith('!folders!'))
        .map(({ doc }) => [doc._id, doc]),
    );
    for (const doc of backgrounds) {
      const folder = folders[doc.folder];
      expect(folder.name).toBe(doc.type === 'upbringing' ? 'Upbringings' : 'Careers');
      expect(folders[folder.folder].name.toLowerCase()).toBe(`${doc.system.era} era`);
    }
  });
});
