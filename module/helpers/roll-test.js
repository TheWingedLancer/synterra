// @ts-check
// Thin adapter between the sheets and the pure test rules: asks for difficulty, rolls the dice, and posts the result
// as a `test` chat message. All arithmetic is in tests.js, magic.js and combat.js.

import { SYSTEM_ID } from '../constants.js';
import { DIFFICULTIES, addDos, evaluateRoll, flipRoll, standingModifiers, targetNumber } from './tests.js';
import { psychicFeedbackDice, triggersFeedback, wildManaBacklash } from './magic.js';

export const TEST_CARD = `systems/${SYSTEM_ID}/templates/chat/test-card.hbs`;
const TEST_DIALOG = `systems/${SYSTEM_ID}/templates/dialog/test-dialog.hbs`;

/**
 * @typedef {object} TestRequest
 * @property {string} label - What is being tested, as shown on the card.
 * @property {string} attribute - The governing attribute key.
 * @property {number} rating - The rating to test against before modifiers.
 * @property {'trained' | 'untrained' | 'improvised' | 'attribute'} mode - How the skill is used.
 * @property {string} [skill] - The skill key, if any.
 * @property {Item} [item] - The weapon, spell or power being used.
 * @property {number} [fixedDifficulty=0] - A difficulty the item sets (a spell's difficulty).
 * @property {{key: string, value: number}[]} [extraModifiers] - Modifiers the caller already knows (Local Laws).
 * @property {object} [attack] - Attack details to save on the card.
 * @property {object} [cast] - Casting details to save on the card.
 * @property {boolean} [prompt=true] - Ask for difficulty and a situational modifier first.
 */

/**
 * Asks the player for the difficulty and any situational modifier.
 *
 * @param {string} label - The test's label, for the window title.
 * @returns {Promise<{difficulty: number, situational: number} | null>} The choice, or null if cancelled.
 */
async function promptDifficulty(label) {
  const content = await foundry.applications.handlebars.renderTemplate(TEST_DIALOG, {
    difficulties: DIFFICULTIES.map((entry) => ({
      ...entry,
      label: game.i18n.localize(`SYNTERRA.Difficulty.${entry.key}`),
      selected: entry.key === 'standard',
    })),
  });
  try {
    return await foundry.applications.api.DialogV2.prompt({
      window: { title: game.i18n.format('SYNTERRA.Test.DialogTitle', { label }) },
      content,
      ok: {
        label: game.i18n.localize('SYNTERRA.Test.Roll'),
        callback: (_event, button) => ({
          difficulty: Number(button.form.elements.difficulty.value) || 0,
          situational: Number(button.form.elements.situational.value) || 0,
        }),
      },
      rejectClose: false,
    });
  } catch {
    return null;
  }
}

/**
 * Builds the template context for a test card from the message's saved data.
 *
 * @param {any} system - The `test` message's system data.
 * @param {Actor | null} actor - The tested actor, if it still exists.
 * @returns {object} Template context.
 */
export function cardContext(system, actor) {
  const result = system.result;
  const outcome = result.success ? (result.critical ? 'critical' : 'success') : result.fumble ? 'fumble' : 'failure';
  const difficulty = DIFFICULTIES.find((entry) => entry.modifier === system.difficulty);
  return {
    system,
    outcome,
    outcomeLabel: game.i18n.localize(`SYNTERRA.Test.Outcome.${outcome}`),
    degrees: result.success
      ? game.i18n.format('SYNTERRA.Test.Dos', { n: result.dos })
      : game.i18n.format('SYNTERRA.Test.Dof', { n: result.dof }),
    difficultyLabel: difficulty ? game.i18n.localize(`SYNTERRA.Difficulty.${difficulty.key}`) : '',
    modifiers: system.modifiers.filter((modifier) => modifier.value !== 0),
    modeLabel: system.mode === 'trained' ? '' : game.i18n.localize(`SYNTERRA.TestMode.${system.mode}`),
    anchorUses: system.anchorUses.map((use) => game.i18n.localize(`SYNTERRA.AnchorUse.${use}`)),
    anchorPoints: actor?.type === 'character' ? actor.system.anchor.points.value : null,
    hasAttack: system.attack.mode !== 'none' && Boolean(system.attack.damage),
    isCast: system.cast.kind !== 'none',
    feedbackDice: system.cast.feedbackDice,
  };
}

/**
 * Rolls a test and posts it to chat.
 *
 * @param {Actor} actor - Who is testing.
 * @param {TestRequest} request - What is being tested.
 * @returns {Promise<ChatMessage | null>} The chat message, or null if cancelled.
 */
export async function rollTest(actor, request) {
  const choice = request.prompt === false ? { difficulty: 0, situational: 0 } : await promptDifficulty(request.label);
  if (!choice) return null;

  const modifiers = [
    ...standingModifiers(request.attribute, actor.system.penalties ?? {}),
    ...(request.extraModifiers ?? []),
  ];
  if (request.fixedDifficulty) modifiers.push({ key: 'itemDifficulty', value: request.fixedDifficulty });
  if (choice.situational) modifiers.push({ key: 'situational', value: choice.situational });

  const target = targetNumber({
    rating: request.rating,
    difficulty: choice.difficulty,
    modifiers: modifiers.map((modifier) => modifier.value),
  });
  const roll = await new Roll('1d100').evaluate();
  const result = evaluateRoll(roll.total, target.target);

  const system = {
    actor: actor.uuid,
    item: request.item?.uuid ?? null,
    skill: request.skill ?? '',
    label: request.label,
    attribute: request.attribute,
    mode: request.mode,
    rating: request.rating,
    difficulty: choice.difficulty,
    modifiers: modifiers.map((modifier) => ({
      label: game.i18n.localize(`SYNTERRA.Modifier.${modifier.key}`),
      value: modifier.value,
    })),
    result,
    anchorUses: [],
    attack: request.attack ?? { mode: 'none' },
    cast: finishCast(request.cast, result),
  };

  const content = await foundry.applications.handlebars.renderTemplate(TEST_CARD, cardContext(system, actor));
  return ChatMessage.implementation.create({
    type: 'test',
    system,
    content,
    rolls: [roll],
    speaker: ChatMessage.implementation.getSpeaker({ actor }),
  });
}

/**
 * Adds Backlash and Psychic Feedback to casting details once the roll is known.
 *
 * @param {any} cast - Casting details from the caller, or undefined.
 * @param {import('./tests.js').TestResult} result - The casting roll.
 * @returns {object} Casting details for the card.
 */
function finishCast(cast, result) {
  if (!cast) return { kind: 'none' };
  const wild = cast.localLaw === 'wild';
  if (cast.kind === 'spell') {
    return { ...cast, backlash: result.fumble || (wild && wildManaBacklash(result.roll)), feedbackDice: 0 };
  }
  const feedback = triggersFeedback(result, wild) ? psychicFeedbackDice(result) : 0;
  return { ...cast, backlash: false, feedbackDice: feedback };
}

/**
 * Spends an Anchor Point on a test card: Flip the dice, Reroll, or add +1 DoS (Chapter 2).
 *
 * @param {ChatMessage} message - The `test` chat message.
 * @param {'flip' | 'reroll' | 'dos'} use - How the point is spent.
 * @returns {Promise<void>}
 */
export async function spendAnchorPoint(message, use) {
  const actor = /** @type {Actor | null} */ (await fromUuid(message.system.actor));
  if (!actor?.isOwner || actor.type !== 'character') return;
  const points = actor.system.anchor.points.value;
  if (points < 1) {
    ui.notifications.warn(game.i18n.localize('SYNTERRA.Test.NoAnchorPoints'));
    return;
  }

  const old = message.system.result;
  let result = old;
  const rolls = [...message.rolls];
  if (use === 'flip') result = evaluateRoll(flipRoll(old.roll), old.target);
  else if (use === 'reroll') {
    const roll = await new Roll('1d100').evaluate();
    rolls.push(roll);
    result = evaluateRoll(roll.total, old.target);
  } else if (use === 'dos') {
    if (!old.success) return;
    result = addDos(old);
  }

  await actor.update({ 'system.anchor.points.value': points - 1 });
  const system = foundry.utils.mergeObject(message.system.toObject(), {
    result,
    anchorUses: [...message.system.anchorUses, use],
  });
  system.cast = finishCast(system.cast.kind === 'none' ? undefined : system.cast, result);
  const content = await foundry.applications.handlebars.renderTemplate(TEST_CARD, cardContext(system, actor));
  await message.update({ system, content, rolls: rolls.map((roll) => roll.toJSON()) });
}

/**
 * Rolls damage for an attack card: weapon dice + net DoS + Damage Bonus. Armor is applied by the GM for now.
 *
 * @param {ChatMessage} message - The `test` chat message for the attack.
 * @returns {Promise<ChatMessage | undefined>} The damage message.
 */
export async function rollDamage(message) {
  const { attack, result } = message.system;
  if (!result.success || !attack.damage) return undefined;
  // Area attacks don't aim, so the attacker's DoS don't add to their damage (Chapter 8).
  const bonus = (attack.mode === 'area' ? 0 : result.dos) + (attack.damageBonus ?? 0);
  const roll = await new Roll(`${attack.damage} + ${bonus}`).evaluate();
  const flavor = game.i18n.format('SYNTERRA.Test.DamageFlavor', {
    label: message.system.label,
    type: game.i18n.localize(`SYNTERRA.DamageType.${attack.damageType}`),
    ap: attack.ap,
  });
  return roll.toMessage({ speaker: message.speaker, flavor });
}

/**
 * Wires the buttons on test cards. Buttons for Anchor Points show only to the tested actor's owners.
 *
 * @param {ChatMessage} message - The rendered message.
 * @param {HTMLElement} html - Its HTML.
 */
export function activateTestCard(message, html) {
  if (message.type !== 'test') return;
  const actor = fromUuidSync(message.system.actor);
  const owner = Boolean(actor?.isOwner);
  for (const element of html.querySelectorAll('[data-owner-only]')) if (!owner) element.remove();
  html
    .querySelectorAll('[data-anchor]')
    .forEach((button) =>
      button.addEventListener('click', () =>
        spendAnchorPoint(message, /** @type {any} */ (button).dataset.anchor).catch((error) =>
          console.error(`${SYSTEM_ID} | Anchor Point spend failed`, error),
        ),
      ),
    );
  html
    .querySelector('[data-damage]')
    ?.addEventListener('click', () =>
      rollDamage(message).catch((error) => console.error(`${SYSTEM_ID} | Damage roll failed`, error)),
    );
}
