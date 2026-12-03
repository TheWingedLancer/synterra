// Checks the Armor and Gear compendium source in packs/_source/armor-gear/ against the data model.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { ATTRIBUTES, CYBERWARE_POWER, ITEM_ERAS, POWER_TYPES } from '../../module/constants.js';

const DIR = 'packs/_source/armor-gear';
const docs = readdirSync(DIR)
  .filter((name) => name.endsWith('.yml'))
  .map((name) => ({ file: name, doc: parse(readFileSync(path.join(DIR, name), 'utf8')) }));
const items = docs.filter(({ doc }) => doc._key.startsWith('!items!')).map(({ doc }) => doc);
const byKey = Object.fromEntries(items.map((doc) => [doc.system.key, doc]));
const ofType = (type) => items.filter((doc) => doc.type === type);
const skillKeys = new Set(
  readdirSync('packs/_source/skills')
    .filter((name) => !name.startsWith('_folder'))
    .map((name) => parse(readFileSync(path.join('packs/_source/skills', name), 'utf8')).system.key),
);
const BONUS_KEY =
  /^system\.bonuses\.(attributes\.(str|agi|tou|int|per|wil|res|cha)|skills\.[a-z-]+|initiative|resist\.(poison|disease)|armor\.all\.(kinetic|ballistic|energy))$/;

describe('Armor and Gear compendium source', () => {
  it('holds the Chapter 7 armor, gear and containers, and the Chapter 17 implants', () => {
    expect(ofType('armor')).toHaveLength(8);
    expect(ofType('gear')).toHaveLength(28);
    expect(ofType('container')).toHaveLength(7);
    expect(ofType('cyberware')).toHaveLength(17);
  });

  it('gives each item a unique id, a file named after its key, and a folder', () => {
    const folderIds = new Set(docs.filter(({ doc }) => doc._key.startsWith('!folders!')).map(({ doc }) => doc._id));
    const ids = new Set();
    for (const { file, doc } of docs) {
      ids.add(doc._id);
      if (!doc._key.startsWith('!items!')) continue;
      expect(file).toBe(`${doc.system.key}.yml`);
      expect(folderIds).toContain(doc.folder);
      expect(ITEM_ERAS).toContain(doc.system.era);
      expect(POWER_TYPES).toContain(doc.system.power.type);
    }
    expect(ids.size).toBe(docs.length);
  });

  it('gives every item a price in at least one currency', () => {
    for (const doc of items) expect(Object.values(doc.system.price).some((value) => value > 0)).toBe(true);
  });

  it('only uses skill penalties, tool skills and effect keys the system knows', () => {
    for (const doc of ofType('armor')) {
      for (const { target } of doc.system.skillPenalties) {
        if (target.startsWith('attr:')) expect(ATTRIBUTES).toContain(target.slice(5));
        else expect(skillKeys).toContain(target);
      }
    }
    for (const doc of ofType('gear'))
      if (doc.system.toolFor.skill) expect(skillKeys).toContain(doc.system.toolFor.skill);
    for (const doc of items) {
      for (const effect of doc.effects) {
        expect(effect._key).toBe(`!items.effects!${doc._id}.${effect._id}`);
        for (const change of effect.system.changes) {
          expect(change.key).toMatch(BONUS_KEY);
          const skill = change.key.match(/skills\.(.+)$/)?.[1];
          if (skill) expect(skillKeys).toContain(skill);
        }
      }
    }
  });

  it('matches the Handbook on key figures', () => {
    expect(byKey['plate'].system.values).toEqual({ kinetic: 6, ballistic: 3, energy: 2 });
    expect(byKey['exo-rig-hardsuit'].system.encUnpowered).toBe(10);
    expect(byKey['exo-rig-hardsuit'].system.restricted).toBe(true);
    expect(byKey['quiver-or-bandolier'].system.accepts).toBe('ammo');
    expect(byKey['cortex-coprocessor'].system.integration).toBe(3);
    for (const doc of ofType('cyberware')) expect(CYBERWARE_POWER).toContain(doc.system.implantPower);
  });
});
