import { describe, expect, it } from 'vitest';
import {
  areaDamage,
  criticalWoundSeverity,
  damage,
  hitLocation,
  outnumberedPenalty,
  reverseDigits,
  vehicleHitLocation,
  vehicleState,
} from '../../module/helpers/combat.js';

describe('hit locations', () => {
  it('reverses the attack roll: 37 hits location 73', () => {
    expect(reverseDigits(37)).toBe(73);
    expect(hitLocation(37)).toBe('torso');
  });

  it('reads 00 as the last location and 10 as 01', () => {
    expect(hitLocation(100)).toBe('leftLeg');
    expect(hitLocation(10)).toBe('head');
  });

  it('uses the body plan table', () => {
    expect(hitLocation(19, 'quadruped')).toBe('tail');
    expect(hitLocation(9, 'quadruped')).toBe('leftHindLeg');
    expect(hitLocation(51, 'serpentine')).toBe('head');
    expect(hitLocation(21, 'machine')).toBe('propulsion');
  });

  it('uses the vehicle table', () => {
    expect(vehicleHitLocation(1)).toBe('occupant');
    expect(vehicleHitLocation(16)).toBe('propulsion');
  });
});

describe('damage', () => {
  it('adds net DoS and Damage Bonus and subtracts armor reduced by AP', () => {
    expect(damage({ dice: 8, netDos: 2, damageBonus: 1, armor: 4, ap: 1 })).toBe(8);
  });

  it('never goes below 0, and AP never raises damage past the dice', () => {
    expect(damage({ dice: 3, armor: 10 })).toBe(0);
    expect(damage({ dice: 6, armor: 2, ap: 8 })).toBe(6);
  });

  it('counts armor at half for Crush', () => {
    expect(damage({ dice: 7, netDos: 2, armor: 5, armorFactor: 0.5 })).toBe(7);
  });
});

describe('areaDamage', () => {
  it('halves the damage on a successful Dodge, and stops the extra effect with 2+ DoS', () => {
    expect(areaDamage(15, { type: 'dodge', success: true, dos: 1 })).toEqual({
      dice: 7,
      riderApplies: true,
      prone: false,
    });
    expect(areaDamage(15, { type: 'dodge', success: true, dos: 2 }).riderApplies).toBe(false);
  });

  it('avoids everything on a successful Dive for cover, leaving the target Prone', () => {
    expect(areaDamage(15, { type: 'dive', success: true, dos: 1 })).toEqual({
      dice: 0,
      riderApplies: false,
      prone: true,
    });
  });

  it('deals full damage on a failed reaction', () => {
    expect(areaDamage(15, { type: 'dodge', success: false })).toEqual({ dice: 15, riderApplies: true, prone: false });
  });
});

describe('criticalWoundSeverity', () => {
  it('follows the Chapter 8 bands', () => {
    expect(criticalWoundSeverity(30)).toBe('minor');
    expect(criticalWoundSeverity(31)).toBe('serious');
    expect(criticalWoundSeverity(90)).toBe('grave');
    expect(criticalWoundSeverity(110)).toBe('maiming');
    expect(criticalWoundSeverity(100, 2)).toBe('mortal');
  });

  it('adds 10 per point below 0 Health', () => {
    expect(criticalWoundSeverity(25, 1)).toBe('serious');
  });

  it('makes wounds one step lighter for Enormous and Colossal creatures', () => {
    expect(criticalWoundSeverity(50, 0, { size: 'enormous' })).toBe('minor');
    expect(criticalWoundSeverity(20, 0, { size: 'colossal' })).toBeNull();
  });
});

describe('outnumberedPenalty', () => {
  it('is -10 per enemy beyond the first, to -30', () => {
    expect(outnumberedPenalty(1)).toBe(-0);
    expect(outnumberedPenalty(3)).toBe(-20);
    expect(outnumberedPenalty(6)).toBe(-30);
  });

  it('is reduced by Crowd Fighter', () => {
    expect(outnumberedPenalty(4, 1)).toBe(-20);
    expect(outnumberedPenalty(4, 3)).toBe(-0);
  });
});

describe('vehicleState', () => {
  it('follows the Chapter 16 thresholds', () => {
    expect(vehicleState(40, 40)).toBe('intact');
    expect(vehicleState(20, 40)).toBe('damaged');
    expect(vehicleState(0, 40)).toBe('disabled');
    expect(vehicleState(-20, 40)).toBe('disabled');
    expect(vehicleState(-21, 40)).toBe('destroyed');
  });
});
