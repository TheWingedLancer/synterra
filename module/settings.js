// @ts-check
// World and client settings, registered during init.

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

  game.settings.register(SYSTEM_ID, 'uiTheme', {
    name: 'SYNTERRA.Settings.UiTheme.Name',
    hint: 'SYNTERRA.Settings.UiTheme.Hint',
    scope: 'client',
    config: true,
    type: String,
    choices: {
      synterra: 'SYNTERRA.Settings.UiTheme.synterra',
      foundry: 'SYNTERRA.Settings.UiTheme.foundry',
    },
    default: 'synterra',
    onChange: applyUiTheme,
  });
  applyUiTheme(game.settings.get(SYSTEM_ID, 'uiTheme'));
}

/**
 * Turns the Synterra interface colors (medium blue with silver text) on or off for this browser.
 *
 * @param {string} theme - "synterra" or "foundry".
 */
export function applyUiTheme(theme) {
  document.body.classList.toggle('synterra-ui', theme === 'synterra');
}
