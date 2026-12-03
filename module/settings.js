// @ts-check
// World settings, registered during init.

import { SYSTEM_ID } from './constants.js';

/**
 * Registers the system's world settings.
 */
export function registerSettings() {
  game.settings.register(SYSTEM_ID, 'schemaVersion', {
    name: 'SYNTERRA.Settings.SchemaVersion',
    scope: 'world',
    config: false,
    type: Number,
    default: 0,
  });

  game.settings.register(SYSTEM_ID, 'activeEarth', {
    name: 'SYNTERRA.Settings.ActiveEarth.Name',
    hint: 'SYNTERRA.Settings.ActiveEarth.Hint',
    scope: 'world',
    config: false,
    type: String,
    default: '',
  });

  game.settings.register(SYSTEM_ID, 'learningByDoing', {
    name: 'SYNTERRA.Settings.LearningByDoing.Name',
    hint: 'SYNTERRA.Settings.LearningByDoing.Hint',
    scope: 'world',
    config: true,
    type: Boolean,
    default: false,
  });
}
