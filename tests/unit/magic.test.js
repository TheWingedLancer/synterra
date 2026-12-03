import { describe, expect, it } from 'vitest';
import {
  backlash,
  castingModifiers,
  feedbackCanTeach,
  freeStartingAbilities,
  psychicFeedbackDice,
  tierRequirement,
  triggersFeedback,
  wildManaBacklash,
} from '../../module/helpers/magic.js';
import { evaluateRoll } from '../../module/helpers/tests.js';

describe('castingModifiers for spells', () => {
  it('uses the mana modifier', () => {
    expect(castingModifiers({ kind: 'spell', localLaw: 'rich', tier: 2 }).modifier).toBe(20);
    expect(castingModifiers({ kind: 'spell', localLaw: 'faint', tier: 1 }).modifier).toBe(-30);
  });

  it('blocks casting on a Null Earth without enough Mana Reserve', () => {
    expect(castingModifiers({ kind: 'spell', localLaw: 'null', tier: 1 })).toMatchObject({
      allowed: false,
      reason: 'NullNoReserve',
    });
  });

  it('allows Tier 1 and 2 on a Null Earth at -30, costing MR equal to the Tier', () => {
    expect(castingModifiers({ kind: 'spell', localLaw: 'null', tier: 2, manaReserve: 3 })).toMatchObject({
      allowed: true,
      modifier: -30,
      manaReserveCost: 2,
    });
    expect(castingModifiers({ kind: 'spell', localLaw: 'null', tier: 3, manaReserve: 4 }).allowed).toBe(false);
  });

  it('spends 1 MR to ignore the Faint penalty', () => {
    expect(
      castingModifiers({ kind: 'spell', localLaw: 'faint', tier: 1, manaReserve: 1, spendReserveOnFaint: true }),
    ).toMatchObject({ modifier: 0, manaReserveCost: 1 });
  });

  it('adds -5 per Integration point used', () => {
    expect(castingModifiers({ kind: 'spell', localLaw: 'present', tier: 1, integrationUsed: 3 }).modifier).toBe(-15);
  });
});

describe('castingModifiers for powers', () => {
  it('works on a Null Psi Field at -40 and double Strain', () => {
    expect(castingModifiers({ kind: 'power', localLaw: 'null', tier: 1 })).toMatchObject({
      allowed: true,
      modifier: -40,
      strainMultiplier: 2,
    });
  });

  it('marks Wild Psi Fields', () => {
    expect(castingModifiers({ kind: 'power', localLaw: 'wild', tier: 1 })).toMatchObject({ modifier: 20, wild: true });
  });
});

describe('Backlash', () => {
  it('triggers on Wild mana for rolls ending in 0 or 5', () => {
    expect(wildManaBacklash(35)).toBe(true);
    expect(wildManaBacklash(40)).toBe(true);
    expect(wildManaBacklash(41)).toBe(false);
  });

  it('reads the d10 table', () => {
    expect(backlash(4)).toBe('health');
    expect(backlash(7)).toBe('doubleStrain');
    expect(backlash(9)).toBe('wrongTarget');
    expect(backlash(10)).toBe('noticed');
  });
});

describe('Psychic Feedback', () => {
  it('deals 1d5 per DoF, to a maximum of 5d5', () => {
    expect(psychicFeedbackDice(evaluateRoll(66, 55))).toBe(2);
    expect(psychicFeedbackDice(evaluateRoll(100, 45))).toBe(5);
  });

  it('deals 1d5 on a doubles success on a Wild Psi Field', () => {
    expect(psychicFeedbackDice(evaluateRoll(33, 55))).toBe(1);
  });

  it('triggers on any fumble, and on any doubles when Wild', () => {
    expect(triggersFeedback(evaluateRoll(66, 55), false)).toBe(true);
    expect(triggersFeedback(evaluateRoll(33, 55), false)).toBe(false);
    expect(triggersFeedback(evaluateRoll(33, 55), true)).toBe(true);
  });

  it('can teach a power only if it left the psion Bloodied or Down and alive', () => {
    expect(feedbackCanTeach({ bloodied: true, down: false, dead: false })).toBe(true);
    expect(feedbackCanTeach({ bloodied: false, down: false, dead: false })).toBe(false);
    expect(feedbackCanTeach({ bloodied: false, down: true, dead: true })).toBe(false);
  });
});

describe('learning spells and powers', () => {
  it('needs the Tier training and XP from Chapter 11', () => {
    expect(tierRequirement(1)).toEqual({ minTraining: 0, xp: 5 });
    expect(tierRequirement(3)).toEqual({ minTraining: 30, xp: 15 });
  });

  it('grants RES / 10 free Tier 1 entries, minimum 2', () => {
    expect(freeStartingAbilities(40)).toBe(4);
    expect(freeStartingAbilities(15)).toBe(2);
  });
});
