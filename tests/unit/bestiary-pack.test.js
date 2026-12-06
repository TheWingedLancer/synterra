// Checks the Bestiary compendium source in packs/_source/bestiary/: every actor is complete, its embedded items are
// keyed correctly, and spot-checked skill ratings come out at the Bestiary's numbers.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { ATTRIBUTES, BODY_PLANS, SIZES, THREATS } from '../../module/constants.js';

const DIR = 'packs/_source/bestiary';
const docs = readdirSync(DIR)
  .filter((name) => name.endsWith('.yml'))
  .map((name) => parse(readFileSync(path.join(DIR, name), 'utf8')));
const folders = docs.filter((doc) => doc._key.startsWith('!folders!'));
const actors = docs.filter((doc) => doc._key.startsWith('!actors!'));
const byName = Object.fromEntries(actors.map((doc) => [doc.name, doc]));
const skillKeys = new Set(
  readdirSync('packs/_source/skills')
    .filter((name) => !name.startsWith('_'))
    .map((name) => parse(readFileSync(path.join('packs/_source/skills', name), 'utf8')).system.key),
);

/**
 * A skill's rating as the sheet works it out: attribute + training + skill bonuses from Facets and actor effects.
 *
 * @param {any} actor - The actor source.
 * @param {string} key - Skill key.
 * @returns {number} The rating.
 */
function rating(actor, key) {
  const skill = actor.items.find((item) => item.type === 'skill' && item.system.key === key);
  const attribute = actor.system.attributes[skill.system.attribute].initial ?? 0;
  const changes = [
    ...actor.effects,
    ...actor.items.filter((item) => item.type === 'facet').flatMap((item) => item.effects),
  ].flatMap((effect) => effect.system.changes);
  const bonus = changes
    .filter((change) => change.key === `system.bonuses.skills.${key}`)
    .reduce((sum, change) => sum + Number(change.value), 0);
  return attribute + skill.system.training + bonus;
}

describe('Bestiary compendium source', () => {
  it('holds all 79 stat blocks: 35 people as NPCs and 44 creatures', () => {
    expect(actors).toHaveLength(79);
    expect(actors.filter((doc) => doc.type === 'npc')).toHaveLength(35);
    expect(actors.filter((doc) => doc.type === 'creature')).toHaveLength(44);
  });

  it('gives every actor valid core data and a folder', () => {
    const folderIds = new Set(folders.map((folder) => folder._id));
    for (const actor of actors) {
      expect(folderIds).toContain(actor.folder);
      expect(THREATS).toContain(actor.system.threat);
      expect(SIZES).toContain(actor.system.size);
      expect(BODY_PLANS).toContain(actor.system.bodyPlan);
      expect(Object.keys(actor.system.attributes)).toEqual(ATTRIBUTES);
      expect(actor.system.health.value).toBeGreaterThan(0);
    }
  });

  it('keys embedded items and effects to their actor, uniquely', () => {
    const ids = new Set();
    for (const actor of actors) {
      expect(actor._key).toBe(`!actors!${actor._id}`);
      ids.add(actor._id);
      const itemIds = new Set();
      for (const item of actor.items) {
        expect(item._key).toBe(`!actors.items!${actor._id}.${item._id}`);
        itemIds.add(item._id);
        for (const effect of item.effects)
          expect(effect._key).toBe(`!actors.items.effects!${actor._id}.${item._id}.${effect._id}`);
      }
      expect(itemIds.size).toBe(actor.items.length);
      for (const effect of actor.effects) expect(effect._key).toBe(`!actors.effects!${actor._id}.${effect._id}`);
    }
    expect(ids.size).toBe(actors.length);
  });

  it('only uses skills from the Skills pack, and every attack has a skill', () => {
    for (const actor of actors) {
      for (const item of actor.items) {
        if (item.type === 'skill') expect(skillKeys).toContain(item.system.key);
        if (item.type === 'weapon') expect(skillKeys).toContain(item.system.skill);
      }
    }
  });

  it('reproduces the Bestiary skill ratings, including ones below the attribute', () => {
    expect(rating(byName['Proctor'], 'deceive')).toBe(65);
    expect(rating(byName['Null Hound'], 'natural-weapons')).toBe(55);
    expect(rating(byName['Bear'], 'athletics')).toBe(60);
    expect(rating(byName['Elephant'], 'athletics')).toBe(45);
    expect(rating(byName['Healer'], 'composure')).toBe(40);
    expect(rating(byName['Warden-Captain'], 'composure')).toBe(70);
  });

  it('builds creatures with natural armor, listed Move and natural attacks', () => {
    const hound = byName['Null Hound'];
    expect(hound.type).toBe('creature');
    expect(hound.system.natural).toEqual({ kinetic: 4, ballistic: 2, energy: 2 });
    expect(hound.system.movement).toMatchObject({ mode: 'fixed', walk: 27 });
    const bite = hound.items.find((item) => item.type === 'weapon');
    expect(bite.system).toMatchObject({ damage: '1d10', ap: 2, natural: true, skill: 'natural-weapons' });
    expect(byName['Rat swarm'].effects.some((effect) => effect.name === 'Stat block Health')).toBe(true);
  });

  it('equips people with gear from the other compendiums', () => {
    const warden = byName['Warden'];
    expect(warden.type).toBe('npc');
    expect(warden.items.map((item) => item.name)).toEqual(
      expect.arrayContaining(['Exo-Rig hardsuit', 'Plasma rifle', 'Stun baton', 'Armor Drilled', 'Rapid Fire']),
    );
    expect(byName['Court mage'].items.filter((item) => item.type === 'spell')).toHaveLength(3);
    expect(byName['Corporate operative'].items.find((item) => item.name === 'Reflex booster').system.installed).toBe(
      true,
    );
  });
});
