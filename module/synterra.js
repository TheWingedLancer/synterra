// @ts-check
// Synterra system entry point. Everything touching Foundry happens inside lifecycle hooks.

import * as constants from './constants.js';
import { ACTOR_MODELS, CHAT_MESSAGE_MODELS, ITEM_MODELS, JOURNAL_PAGE_MODELS } from './data/index.js';
import SynterraActiveEffect from './documents/active-effect.js';
import SynterraActor from './documents/actor.js';
import SynterraItem from './documents/item.js';
import * as rules from './helpers/index.js';
import { activateTestCard, rollTest } from './helpers/roll-test.js';
import { migrateWorld } from './migrations/index.js';
import { registerSettings } from './settings.js';
import CharacterSheet from './sheets/character-sheet.js';
import NpcSheet from './sheets/npc-sheet.js';
import VehicleSheet from './sheets/vehicle-sheet.js';
import SynterraItemSheet from './sheets/item-sheet.js';

const { SYSTEM_ID, STATUS_IDS, AUTOMATIC_STATUSES } = constants;

/** Placeholder status icons from Foundry core until the system ships its own. */
const STATUS_ICONS = {
  prone: 'icons/svg/falling.svg',
  stunned: 'icons/svg/daze.svg',
  bleeding: 'icons/svg/blood.svg',
  blinded: 'icons/svg/blind.svg',
  deafened: 'icons/svg/deaf.svg',
  unconscious: 'icons/svg/unconscious.svg',
  down: 'icons/svg/skull.svg',
  bloodied: 'icons/svg/degen.svg',
  breathless: 'icons/svg/silenced.svg',
  burning: 'icons/svg/fire.svg',
  drenched: 'icons/svg/aura.svg',
  restrained: 'icons/svg/net.svg',
  chilled: 'icons/svg/frozen.svg',
  corroding: 'icons/svg/acid.svg',
  swallowed: 'icons/svg/hazard.svg',
};

Hooks.once('init', () => {
  console.log(`${SYSTEM_ID} | Initializing Synterra`);

  CONFIG.SYNTERRA = constants;
  game.synterra = { rules, rollTest };

  CONFIG.Actor.documentClass = SynterraActor;
  CONFIG.Item.documentClass = SynterraItem;
  CONFIG.ActiveEffect.documentClass = SynterraActiveEffect;

  Object.assign(CONFIG.Actor.dataModels, ACTOR_MODELS);
  Object.assign(CONFIG.Item.dataModels, ITEM_MODELS);
  Object.assign(CONFIG.JournalEntryPage.dataModels, JOURNAL_PAGE_MODELS);
  Object.assign(CONFIG.ChatMessage.dataModels, CHAT_MESSAGE_MODELS);

  CONFIG.Actor.trackableAttributes = {
    character: { bar: ['health', 'strain'], value: ['fatigue'] },
    npc: { bar: ['health', 'strain'], value: ['fatigue'] },
    creature: { bar: ['health'], value: ['fatigue'] },
    vehicle: { bar: ['structure'], value: [] },
  };

  CONFIG.statusEffects = STATUS_IDS.map((id) => ({
    id,
    name: `SYNTERRA.Status.${id}`,
    img: STATUS_ICONS[id],
    hud: !AUTOMATIC_STATUSES.includes(id),
  }));

  CONFIG.Combat.initiative = { formula: '1d10 + @initiative', decimals: 0 };

  registerSettings();
  registerSheets();
  Hooks.on('renderChatMessageHTML', (message, html) => activateTestCard(message, html));
  foundry.applications.handlebars.loadTemplates(PARTIALS);

  // In-Foundry tests load only in a development checkout with the Quench module active; releases don't ship tests/.
  if (game.modules.get('quench')?.active) {
    import('../tests/quench/index.js').catch(() => console.warn(`${SYSTEM_ID} | Quench is active, but no tests found`));
  }
});

/** Templates used as partials inside other templates. */
const PARTIALS = [
  `systems/${SYSTEM_ID}/templates/actor/character/weapon-table.hbs`,
  `systems/${SYSTEM_ID}/templates/actor/character/item-rows.hbs`,
];

/** Registers the system's sheets as the defaults for their document types. */
function registerSheets() {
  const { Actors, Items } = foundry.documents.collections;
  Actors.registerSheet(SYSTEM_ID, CharacterSheet, {
    types: ['character'],
    makeDefault: true,
    label: 'SYNTERRA.Sheet.CharacterSheet',
  });
  Actors.registerSheet(SYSTEM_ID, NpcSheet, {
    types: ['npc', 'creature'],
    makeDefault: true,
    label: 'SYNTERRA.Sheet.NpcSheet',
  });
  Actors.registerSheet(SYSTEM_ID, VehicleSheet, {
    types: ['vehicle'],
    makeDefault: true,
    label: 'SYNTERRA.Sheet.VehicleSheet',
  });
  Items.registerSheet(SYSTEM_ID, SynterraItemSheet, { makeDefault: true, label: 'SYNTERRA.Sheet.ItemSheet' });
}

Hooks.once('ready', async () => {
  await migrateWorld();
  console.log(`${SYSTEM_ID} | Ready (Foundry ${game.version})`);
});
