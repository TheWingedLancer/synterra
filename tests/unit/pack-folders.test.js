// Checks that every compendium pack files its items in folders and sorts them alphabetically.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

const ERA_FOLDERS = {
  universal: 'Universal',
  any: 'Any Era',
  iron: 'Iron Era',
  signal: 'Signal Era',
  lattice: 'Lattice Era',
};

/**
 * Loads one pack's source documents.
 *
 * @param {string} pack - Pack folder name.
 * @returns {{folders: any[], items: any[]}} Its folders and items.
 */
function load(pack) {
  const dir = path.join('packs/_source', pack);
  const docs = readdirSync(dir)
    .filter((name) => name.endsWith('.yml'))
    .map((name) => parse(readFileSync(path.join(dir, name), 'utf8')));
  return {
    folders: docs.filter((doc) => doc._key.startsWith('!folders!')),
    items: docs.filter((doc) => doc._key.startsWith('!items!')),
  };
}

/**
 * The top-level folder an item sits in.
 *
 * @param {Record<string, any>} byId - Folders by id.
 * @param {string} id - The item's folder id.
 * @returns {any} The top-level folder.
 */
function rootFolder(byId, id) {
  let folder = byId[id];
  while (folder?.folder) folder = byId[folder.folder];
  return folder;
}

describe.each(['skills', 'weapons', 'armor-gear'])('%s pack folders', (pack) => {
  const { folders, items } = load(pack);
  const byId = Object.fromEntries(folders.map((folder) => [folder._id, folder]));

  it("files every item under its Era's folder", () => {
    for (const item of items) expect(rootFolder(byId, item.folder)?.name).toBe(ERA_FOLDERS[item.system.era]);
  });

  it('sorts folders and items alphabetically', () => {
    for (const folder of folders) expect(folder.sorting).toBe('a');
    const bySort = [...items].sort((a, b) => a.sort - b.sort).map((item) => item.name.toLowerCase());
    expect(bySort).toEqual([...bySort].sort());
  });
});

describe('spells-powers pack folders', () => {
  const { folders, items } = load('spells-powers');

  it('keeps Tradition and Discipline folders, sorted alphabetically', () => {
    for (const folder of folders) expect(folder.sorting).toBe('a');
    const bySort = [...items].sort((a, b) => a.sort - b.sort).map((item) => item.name.toLowerCase());
    expect(bySort).toEqual([...bySort].sort());
  });
});
