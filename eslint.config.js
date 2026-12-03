import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default [
  { ignores: ['dist', 'node_modules', 'packs/*/', '!packs/_source/'] },
  js.configs.recommended,
  {
    files: ['module/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        // FoundryVTT runtime globals
        game: 'readonly',
        canvas: 'readonly',
        ui: 'readonly',
        Hooks: 'readonly',
        CONFIG: 'readonly',
        foundry: 'readonly',
        ChatMessage: 'readonly',
        Actor: 'readonly',
        Item: 'readonly',
        Token: 'readonly',
        Scene: 'readonly',
        Roll: 'readonly',
        fromUuid: 'readonly',
        fromUuidSync: 'readonly',
      },
    },
  },
  {
    files: ['tests/unit/**/*.js', 'tools/**/*.js', '*.config.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.node },
    },
  },
  {
    files: ['tests/quench/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, game: 'readonly', Hooks: 'readonly', foundry: 'readonly', Actor: 'readonly' },
    },
  },
  prettier,
];
