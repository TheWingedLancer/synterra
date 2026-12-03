import { describe, expect, it } from 'vitest';
import {
  DIFFICULTIES,
  addDos,
  addToExtended,
  evaluateRoll,
  flipRoll,
  resolveAttack,
  resolveOpposed,
  skillUse,
  standingModifiers,
  targetNumber,
  untrainedRating,
} from '../../module/helpers/tests.js';

describe('targetNumber', () => {
  it('adds rating, difficulty and modifiers', () => {
    expect(targetNumber({ rating: 55, difficulty: -10, modifiers: [20, -5] }).target).toBe(60);
  });

  it('clamps the target to 05-95', () => {
    expect(targetNumber({ rating: 20, difficulty: -40 }).target).toBe(5);
    expect(targetNumber({ rating: 90, difficulty: 40 }).target).toBe(95);
  });

  it('lets a rating over 100 cancel 10 points of difficulty penalty per full 10 over', () => {
    const result = targetNumber({ rating: 125, difficulty: -30 });
    expect(result.ignoredPenalty).toBe(20);
    expect(result.raw).toBe(115);
  });

  it('never turns a penalty into a bonus', () => {
    expect(targetNumber({ rating: 140, difficulty: -10 }).ignoredPenalty).toBe(10);
    expect(targetNumber({ rating: 140, difficulty: 20 }).ignoredPenalty).toBe(0);
  });
});

describe('evaluateRoll', () => {
  it('matches the Handbook example: target 57, roll 23 is 4 DoS', () => {
    const result = evaluateRoll(23, 57);
    expect(result.success).toBe(true);
    expect(result.dos).toBe(4);
  });

  it('gives 1 DoS for a bare success on the same tens digit', () => {
    expect(evaluateRoll(52, 57).dos).toBe(1);
  });

  it('counts Degrees of Failure in reverse', () => {
    const result = evaluateRoll(84, 57);
    expect(result.success).toBe(false);
    expect(result.dof).toBe(4);
  });

  it('treats doubles at or under the target as a critical and over it as a fumble', () => {
    expect(evaluateRoll(44, 57).critical).toBe(true);
    expect(evaluateRoll(66, 57).fumble).toBe(true);
  });

  it('always succeeds on 01 and always fails on 00', () => {
    expect(evaluateRoll(1, 5)).toMatchObject({ success: true, critical: true });
    expect(evaluateRoll(100, 95)).toMatchObject({ success: false, fumble: true });
  });

  it('rejects rolls outside 1-100', () => {
    expect(() => evaluateRoll(0, 50)).toThrow(RangeError);
    expect(() => evaluateRoll(101, 50)).toThrow(RangeError);
  });
});

describe('flipRoll', () => {
  it('swaps tens and units', () => {
    expect(flipRoll(82)).toBe(28);
    expect(flipRoll(7)).toBe(70);
    expect(flipRoll(10)).toBe(1);
  });

  it('leaves 00 as 00', () => {
    expect(flipRoll(100)).toBe(100);
  });
});

describe('addDos', () => {
  it('adds to a success and leaves a failure alone', () => {
    expect(addDos(evaluateRoll(23, 57)).dos).toBe(5);
    expect(addDos(evaluateRoll(84, 57)).dos).toBe(0);
  });
});

describe('resolveOpposed', () => {
  it('gives the win to the only side that succeeds', () => {
    const outcome = resolveOpposed(evaluateRoll(23, 57), evaluateRoll(90, 40));
    expect(outcome).toEqual({ winner: 'actor', netDos: 4, bothFailed: false });
  });

  it('compares DoS when both succeed, with ties to the defender', () => {
    expect(resolveOpposed(evaluateRoll(23, 57), evaluateRoll(31, 50)).netDos).toBe(1);
    expect(resolveOpposed(evaluateRoll(23, 57), evaluateRoll(13, 47)).winner).toBe('defender');
  });

  it('gives the win to fewer DoF when both fail', () => {
    const outcome = resolveOpposed(evaluateRoll(62, 57), evaluateRoll(91, 40));
    expect(outcome).toMatchObject({ winner: 'actor', bothFailed: true });
  });
});

describe('resolveAttack', () => {
  it('misses when the attack fails, even if the defense also fails', () => {
    expect(resolveAttack(evaluateRoll(90, 50), evaluateRoll(95, 40))).toEqual({ hit: false, netDos: 0 });
  });

  it('hits with full DoS when the target cannot react', () => {
    expect(resolveAttack(evaluateRoll(23, 57), null)).toEqual({ hit: true, netDos: 4 });
  });

  it('subtracts a successful defense from the attack DoS', () => {
    expect(resolveAttack(evaluateRoll(23, 57), evaluateRoll(32, 45))).toEqual({ hit: true, netDos: 2 });
  });
});

describe('addToExtended', () => {
  it('adds DoS and subtracts DoF', () => {
    expect(addToExtended(3, evaluateRoll(23, 57)).total).toBe(7);
    expect(addToExtended(5, evaluateRoll(84, 57)).total).toBe(1);
  });

  it('causes a Complication instead of going below 0', () => {
    expect(addToExtended(2, evaluateRoll(84, 57))).toEqual({ total: 0, complication: true });
  });
});

describe('untrainedRating', () => {
  it('is half the attribute, rounded down', () => {
    expect(untrainedRating(35)).toBe(17);
  });
});

describe('standingModifiers', () => {
  const penalties = { strain: -10, fatigue: -20, bloodied: -10, encumbranceAgility: -10, encumbrancePhysical: 0 };

  it('applies Strain and Fatigue to every test', () => {
    expect(standingModifiers('int', penalties)).toEqual([
      { key: 'strain', value: -10 },
      { key: 'fatigue', value: -20 },
    ]);
  });

  it('adds Bloodied to physical tests and Burdened to Agility tests', () => {
    expect(standingModifiers('agi', penalties).map((m) => m.key)).toEqual([
      'strain',
      'fatigue',
      'bloodied',
      'burdened',
    ]);
    expect(standingModifiers('str', penalties).map((m) => m.key)).toEqual(['strain', 'fatigue', 'bloodied']);
  });

  it('adds Overloaded to physical tests only', () => {
    expect(standingModifiers('tou', { encumbrancePhysical: -20 })).toEqual([{ key: 'overloaded', value: -20 }]);
    expect(standingModifiers('pre', { encumbrancePhysical: -20 })).toEqual([]);
  });
});

describe('skillUse', () => {
  const base = { rating: 55, attribute: 35, intellect: 40, starred: false, sameEra: true };

  it('uses the rating of an owned skill', () => {
    expect(skillUse({ ...base, owned: true })).toMatchObject({ allowed: true, rating: 55, mode: 'trained' });
  });

  it('uses half the attribute for an unowned, unstarred skill of your Era', () => {
    expect(skillUse({ ...base, owned: false })).toMatchObject({ allowed: true, rating: 17, mode: 'untrained' });
  });

  it("refuses a starred skill you don't have", () => {
    expect(skillUse({ ...base, owned: false, starred: true })).toMatchObject({
      allowed: false,
      reason: 'StarredUntrained',
    });
  });

  it('Improvises a skill from another Era with INT -40, or -20 with Jack of All Worlds', () => {
    expect(skillUse({ ...base, owned: false, sameEra: false })).toMatchObject({ rating: 0, mode: 'improvised' });
    expect(skillUse({ ...base, owned: false, sameEra: false, jackOfAllWorlds: true }).rating).toBe(20);
  });
});

describe('DIFFICULTIES', () => {
  it('runs from Trivial +40 to Heroic -40 in steps the Handbook lists', () => {
    expect(DIFFICULTIES.map((d) => d.modifier)).toEqual([40, 20, 10, 0, -10, -20, -30, -40]);
  });
});
