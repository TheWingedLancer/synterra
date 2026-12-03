// Checks the Skills compendium source in packs/_source/skills/ against the data model and the Player's Handbook.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { ATTRIBUTES, SKILL_CATEGORIES, SKILL_ERAS } from '../../module/constants.js';

const DIR = 'packs/_source/skills';
const files = readdirSync(DIR).filter((name) => name.endsWith('.yml') && !name.startsWith('_folder'));
const skills = files.map((name) => ({ file: name, doc: parse(readFileSync(path.join(DIR, name), 'utf8')) }));
const byKey = Object.fromEntries(skills.map(({ doc }) => [doc.system.key, doc]));

describe('Skills compendium source', () => {
  it('holds every skill in the Handbook, plus Natural Weapons and the Traditions and Disciplines', () => {
    expect(skills).toHaveLength(80);
  });

  it('gives each document a unique 16-character id that matches its LevelDB key', () => {
    const ids = new Set();
    for (const { doc } of skills) {
      expect(doc._id).toMatch(/^[A-Za-z0-9]{16}$/);
      expect(doc._key).toBe(`!items!${doc._id}`);
      ids.add(doc._id);
    }
    expect(ids.size).toBe(skills.length);
  });

  it('names each file after its key, and every key is unique kebab-case', () => {
    for (const { file, doc } of skills) {
      expect(doc.system.key).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(file).toBe(`${doc.system.key}.yml`);
    }
  });

  it('uses only valid categories, Eras and attributes', () => {
    for (const { doc } of skills) {
      expect(doc.type).toBe('skill');
      expect(SKILL_CATEGORIES).toContain(doc.system.category);
      expect(SKILL_ERAS).toContain(doc.system.era);
      expect(ATTRIBUTES).toContain(doc.system.attribute);
      expect(doc.system.training).toBe(0);
    }
  });

  it('matches the Handbook on a sample of skills', () => {
    expect(byKey['drift-sense'].system).toMatchObject({ era: 'universal', attribute: 'res', starred: true });
    expect(byKey['haggling'].system).toMatchObject({ era: 'universal', attribute: 'pre', starred: false });
    expect(byKey['medicine-iron'].system).toMatchObject({ era: 'iron', attribute: 'int', starred: true });
    expect(byKey['firearms'].system).toMatchObject({ era: 'signal', attribute: 'agi', starred: false });
    expect(byKey['cyberware-ops'].system).toMatchObject({ era: 'lattice', attribute: 'tou', starred: true });
    expect(byKey['language'].system.category).toBe('language');
  });

  it('counts the Era skills as the Handbook lists them', () => {
    const count = (era, category = 'general') =>
      skills.filter(({ doc }) => doc.system.era === era && doc.system.category === category).length;
    expect(count('iron')).toBe(15);
    expect(count('signal')).toBe(16);
    expect(count('lattice')).toBe(14);
  });

  it('includes the five Traditions and six Disciplines, all based on RES', () => {
    const of = (category) => skills.filter(({ doc }) => doc.system.category === category).map(({ doc }) => doc);
    expect(
      of('tradition')
        .map((doc) => doc.system.key)
        .sort(),
    ).toEqual(['elemental', 'hermetic', 'runic', 'shamanic', 'theurgy']);
    expect(of('discipline')).toHaveLength(6);
    for (const doc of [...of('tradition'), ...of('discipline')]) expect(doc.system.attribute).toBe('res');
  });
});
