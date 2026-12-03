import { describe, expect, it } from 'vitest';
import {
  anchorPointsMax,
  armorByLocation,
  baseMove,
  carryLimit,
  damageBonus,
  encumbrance,
  expandCoverage,
  fatigueEffects,
  finalMove,
  healthMax,
  healthStatusChanges,
  initiativeBonus,
  integrationInterference,
  integrationLimit,
  isBloodied,
  manaReserveMax,
  moveMultiplier,
  strainPenalty,
  strainThreshold,
  totalEnc,
} from '../../module/helpers/derived.js';

describe('Dana Reyes (Handbook, Chapter 3)', () => {
  const dana = { str: 30, agi: 35, tou: 35, per: 38, wil: 29, res: 27 };

  it('has the derived statistics in the example', () => {
    expect(healthMax(dana.tou, dana.str)).toBe(20);
    expect(damageBonus(dana.str)).toBe(1);
    expect(baseMove(dana.agi)).toBe(7);
    expect(initiativeBonus(dana.agi, dana.per)).toBe(6);
    expect(strainThreshold(dana.wil, dana.res)).toBe(5);
    expect(anchorPointsMax(dana.wil)).toBe(2);
    expect(carryLimit(dana.str, dana.tou)).toBe(13);
  });
});

describe('creatures (Bestiary, Chapter 1)', () => {
  it('gives an elephant 62 Health and a +10 Damage Bonus', () => {
    expect(healthMax(100, 120)).toBe(62);
    expect(damageBonus(120)).toBe(10);
  });

  it('moves a horse with AGI 40 at 24 yards', () => {
    expect(baseMove(40, moveMultiplier('animal', 'large'))).toBe(24);
  });

  it('slows Small and Tiny animals', () => {
    expect(moveMultiplier('animal', 'small')).toBe(2);
    expect(moveMultiplier('animal', 'tiny')).toBe(1);
    expect(moveMultiplier('person', 'large')).toBe(1);
  });
});

describe('damageBonus', () => {
  it('never goes below 0', () => {
    expect(damageBonus(15)).toBe(0);
  });
});

describe('anchorPointsMax', () => {
  it('is at least 2, plus Deep Anchor', () => {
    expect(anchorPointsMax(15)).toBe(2);
    expect(anchorPointsMax(42, 1)).toBe(5);
  });
});

describe('strainPenalty', () => {
  it('is -10 per point over the threshold, counting permanent Strain', () => {
    expect(strainPenalty(3, 0, 5)).toBe(0);
    expect(strainPenalty(4, 3, 5)).toBe(-20);
  });
});

describe('encumbrance', () => {
  it('follows the Chapter 7 thresholds', () => {
    expect(encumbrance(13, 13).state).toBe('unencumbered');
    expect(encumbrance(19, 13)).toMatchObject({ state: 'burdened', agilityPenalty: -10, moveAdjust: -2 });
    expect(encumbrance(26, 13)).toMatchObject({ state: 'overloaded', physicalPenalty: -20, moveHalved: true });
    expect(encumbrance(27, 13).state).toBe('immobile');
  });
});

describe('fatigueEffects', () => {
  it('stacks -10, -2 yards and -3 Carry Limit per level', () => {
    expect(fatigueEffects(2)).toMatchObject({ testPenalty: -20, moveAdjust: -4, carryAdjust: -6, exhausted: false });
  });

  it('stops second Moves at level 3 and collapses at level 4', () => {
    expect(fatigueEffects(3).noSecondMove).toBe(true);
    expect(fatigueEffects(4)).toMatchObject({ exhausted: true, testPenalty: -30 });
  });
});

describe('finalMove', () => {
  it('applies encumbrance and Fatigue, and halves when Overloaded', () => {
    expect(finalMove(8, encumbrance(19, 13), fatigueEffects(1))).toBe(4);
    expect(finalMove(8, encumbrance(26, 13), fatigueEffects(0))).toBe(4);
    expect(finalMove(8, encumbrance(40, 13), fatigueEffects(0))).toBe(1);
  });
});

describe('isBloodied', () => {
  it('is true at half Health or less, above 0', () => {
    expect(isBloodied(10, 20)).toBe(true);
    expect(isBloodied(11, 20)).toBe(false);
    expect(isBloodied(0, 20)).toBe(false);
  });
});

describe('manaReserveMax', () => {
  it('uses RES / 10 for Reservoir and RES / 20 rounded up for Font', () => {
    expect(manaReserveMax(35, { reservoir: true })).toBe(3);
    expect(manaReserveMax(35, { font: true })).toBe(2);
    expect(manaReserveMax(35, { reservoir: true, font: true })).toBe(3);
    expect(manaReserveMax(35, {})).toBe(0);
  });
});

describe('cyberware (Handbook, Chapter 17)', () => {
  it('gives a TOU 35 body 3 Integration and -15 for 3 points used', () => {
    expect(integrationLimit(35)).toBe(3);
    expect(integrationInterference(3)).toBe(-15);
  });
});

describe('armorByLocation', () => {
  it('takes the best worn armor per type and adds natural armor and bonuses', () => {
    const armor = armorByLocation(
      ['head', 'torso'],
      [
        { coverage: ['torso'], kinetic: 2, ballistic: 6, energy: 1 },
        { coverage: ['all'], kinetic: 4, ballistic: 5, energy: 4 },
      ],
      { kinetic: 1, ballistic: 0, energy: 0 },
      { kinetic: 2, ballistic: 2 },
    );
    expect(armor.torso).toEqual({ kinetic: 7, ballistic: 8, energy: 4 });
    expect(armor.head).toEqual({ kinetic: 7, ballistic: 7, energy: 4 });
  });
});

describe('expandCoverage', () => {
  it('expands arms and legs to both sides and keeps all', () => {
    expect(expandCoverage(['torso', 'arms'])).toEqual(['torso', 'rightArm', 'leftArm']);
    expect(expandCoverage(['all'])).toEqual(['all']);
  });
});

describe('totalEnc (Dana Reyes, Handbook Chapter 7)', () => {
  const item = (type, enc, extra = {}) => ({ type, enc, quantity: 1, carried: 'carried', containerId: null, ...extra });

  it('totals 6 for her vest, pistol, ammunition, medical kit and two MREs', () => {
    const items = [
      item('armor', 1, { carried: 'worn' }),
      item('weapon', 1),
      item('gear', 1),
      item('gear', 1),
      item('gear', 1, { quantity: 2 }),
    ];
    expect(totalEnc(items)).toBe(6);
  });

  it('counts containers but not what is inside them, and skips stored items', () => {
    const items = [
      item('container', 2),
      item('gear', 1, { containerId: 'pack' }),
      item('gear', 3, { carried: 'stored' }),
    ];
    expect(totalEnc(items)).toBe(2);
  });

  it('counts carried armor double', () => {
    expect(totalEnc([item('armor', 3)])).toBe(6);
  });
});

describe('healthStatusChanges', () => {
  it('adds Bloodied when Health drops to half', () => {
    expect(healthStatusChanges({ bloodied: true, down: false }, {})).toEqual([{ status: 'bloodied', action: 'add' }]);
  });

  it('swaps Bloodied for Down at 0 Health', () => {
    expect(healthStatusChanges({ bloodied: false, down: true }, { bloodied: 1 })).toEqual([
      { status: 'bloodied', action: 'remove' },
      { status: 'down', action: 'add' },
    ]);
  });

  it('clears a stale Down when Health is restored', () => {
    expect(healthStatusChanges({ bloodied: false, down: false }, { down: 1 })).toEqual([
      { status: 'down', action: 'remove' },
    ]);
  });

  it('removes duplicate copies left by earlier races', () => {
    expect(healthStatusChanges({ bloodied: false, down: true }, { down: 2 })).toEqual([
      { status: 'down', action: 'dedupe' },
    ]);
  });

  it('changes nothing when the statuses already match', () => {
    expect(healthStatusChanges({ bloodied: true, down: false }, { bloodied: 1 })).toEqual([]);
  });
});
