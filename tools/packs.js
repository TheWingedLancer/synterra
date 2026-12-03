// Compiles compendium packs from the YAML source in packs/_source/ into LevelDB packs, or extracts them back.
// Usage: node tools/packs.js compile | extract
import { compilePack, extractPack } from '@foundryvtt/foundryvtt-cli';
import { readdir } from 'node:fs/promises';
import path from 'node:path';

const SOURCE_DIR = 'packs/_source';
const OUTPUT_DIR = 'packs';

const action = process.argv[2];

/**
 * Lists the pack folders under the source directory.
 *
 * @returns {Promise<string[]>} Pack names.
 */
async function listPacks() {
  const entries = await readdir(SOURCE_DIR, { withFileTypes: true });
  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
}

const packs = await listPacks();
for (const pack of packs) {
  const source = path.join(SOURCE_DIR, pack);
  const output = path.join(OUTPUT_DIR, pack);
  if (action === 'compile') {
    await compilePack(source, output, { yaml: true, recursive: true });
    console.log(`synterra | compiled ${pack}`);
  } else if (action === 'extract') {
    await extractPack(output, source, { yaml: true, clean: true });
    console.log(`synterra | extracted ${pack}`);
  } else {
    console.error('synterra | usage: node tools/packs.js compile | extract');
    process.exit(1);
  }
}
if (packs.length === 0) console.log('synterra | no pack sources yet');
