// @ts-check
// World migrations. Each schema version that needs world-wide changes adds a file here and an entry in MIGRATIONS,
// plus a CHANGELOG entry and a fixture test (tests/fixtures/).

import { SCHEMA_VERSION, SYSTEM_ID } from '../constants.js';

/**
 * Migrations by the version they upgrade to. Version 1 is the first schema, so there is nothing to migrate yet.
 *
 * @type {Record<number, () => Promise<void>>}
 */
const MIGRATIONS = {};

/**
 * Runs any migrations the world needs, once, on the active GM's client.
 *
 * @returns {Promise<void>}
 */
export async function migrateWorld() {
  if (!game.user.isActiveGM) return;
  const current = game.settings.get(SYSTEM_ID, 'schemaVersion');
  if (current >= SCHEMA_VERSION) return;

  for (let version = current + 1; version <= SCHEMA_VERSION; version += 1) {
    const migrate = MIGRATIONS[version];
    if (!migrate) continue;
    ui.notifications.info(game.i18n.format('SYNTERRA.Migration.Running', { version }));
    try {
      await migrate();
    } catch (error) {
      ui.notifications.error(game.i18n.localize('SYNTERRA.Migration.Failed'));
      console.error(`${SYSTEM_ID} | Migration to schema ${version} failed`, error);
      return;
    }
  }
  await game.settings.set(SYSTEM_ID, 'schemaVersion', SCHEMA_VERSION);
  console.log(`${SYSTEM_ID} | World schema is now version ${SCHEMA_VERSION}`);
}
