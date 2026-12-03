// Every choice label and status the code uses must exist in lang/en.json, so no UI string is left unlocalized.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { STATUS_IDS } from '../../module/constants.js';

const lang = JSON.parse(readFileSync('lang/en.json', 'utf8'));

/**
 * Lists every .js file under a folder.
 *
 * @param {string} dir - Folder to scan.
 * @returns {string[]} File paths.
 */
function jsFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? jsFiles(full) : full.endsWith('.js') ? [full] : [];
  });
}

/**
 * Reads a dotted key from the language file.
 *
 * @param {string} key - Dotted key.
 * @returns {unknown} The value, or undefined.
 */
function lookup(key) {
  return key.split('.').reduce((node, part) => node?.[part], lang);
}

describe('localization', () => {
  it('has a label for every choice used by a choiceField', () => {
    const missing = [];
    for (const file of jsFiles('module')) {
      const source = readFileSync(file, 'utf8');
      for (const match of source.matchAll(/choiceField\(\s*(\[[^\]]*\]|[A-Z_]+),\s*'(\w+)'/g)) {
        const [, list, group] = match;
        const keys = list.startsWith('[') ? [...list.matchAll(/'(\w+)'/g)].map((m) => m[1]) : [];
        if (!lookup(`SYNTERRA.${group}`)) missing.push(`SYNTERRA.${group}`);
        for (const key of keys) if (!lookup(`SYNTERRA.${group}.${key}`)) missing.push(`SYNTERRA.${group}.${key}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('has a label for every status condition', () => {
    for (const id of STATUS_IDS) expect(lookup(`SYNTERRA.Status.${id}`)).toBeTypeOf('string');
  });

  it('has a label for every document subtype in system.json', () => {
    const manifest = JSON.parse(readFileSync('system.json', 'utf8'));
    for (const [documentName, types] of Object.entries(manifest.documentTypes)) {
      for (const type of Object.keys(types)) expect(lookup(`TYPES.${documentName}.${type}`)).toBeTypeOf('string');
    }
  });
});
