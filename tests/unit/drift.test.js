import { describe, expect, it } from 'vitest';
import {
  echoChance,
  echoLockModifier,
  familiarityNeedsTest,
  tellStage,
  updateFamiliarity,
} from '../../module/helpers/drift.js';

describe('tellStage', () => {
  it('follows the Chapter 12 Tells', () => {
    expect(tellStage(30 * 3600)).toBe(0);
    expect(tellStage(24 * 3600)).toBe(1);
    expect(tellStage(3600)).toBe(2);
    expect(tellStage(600)).toBe(3);
    expect(tellStage(60)).toBe(4);
    expect(tellStage(-5)).toBe(4);
  });

  it('gives Drift-Touched characters the first Tell at 48 hours', () => {
    expect(tellStage(48 * 3600, true)).toBe(1);
    expect(tellStage(30 * 3600, true)).toBe(1);
    expect(tellStage(49 * 3600, true)).toBe(0);
  });

  it('moves Drift-Touched characters one Tell earlier after that, up to Tell 3', () => {
    expect(tellStage(5 * 3600, true)).toBe(2);
    expect(tellStage(1800, true)).toBe(3);
    expect(tellStage(300, true)).toBe(3);
    expect(tellStage(30, true)).toBe(4);
  });
});

describe('echoChance', () => {
  it('starts at 5% and adds each modifier', () => {
    expect(echoChance({ originEra: 'signal', earthEras: ['iron'] })).toBe(5);
    expect(
      echoChance({
        originEra: 'signal',
        earthEras: ['signal'],
        historySimilar: true,
        alternateSelf: true,
        records: true,
        driftMarked: true,
        echoSeeker: true,
      }),
    ).toBe(80);
  });

  it('matches a Mixed Era Earth that includes the Origin Era', () => {
    expect(echoChance({ originEra: 'lattice', earthEras: ['iron', 'lattice'] })).toBe(15);
  });
});

describe('echoLockModifier', () => {
  it('needs 5 Echoes, at -40, and +10 for each extra', () => {
    expect(echoLockModifier(4)).toBeNull();
    expect(echoLockModifier(5)).toBe(-40);
    expect(echoLockModifier(7)).toBe(-20);
  });
});

describe('Familiarity (Game Master’s Guide, Chapter 8)', () => {
  it('matches the Rosa example: fail by 2, then succeed with 1 DoS, for Familiarity 3', () => {
    const afterFailure = updateFamiliarity({ bonus: 0, totalDos: 0 }, { success: false, dos: 0, dof: 2 });
    expect(afterFailure).toEqual({ bonus: 2, totalDos: 0 });
    expect(updateFamiliarity(afterFailure, { success: true, dos: 1, dof: 0 })).toEqual({ bonus: 0, totalDos: 3 });
  });

  it('replaces the old bonus when a second test fails', () => {
    expect(updateFamiliarity({ bonus: 2, totalDos: 0 }, { success: false, dos: 0, dof: 4 })).toEqual({
      bonus: 4,
      totalDos: 0,
    });
  });

  it('stops testing at 10 Familiarity', () => {
    expect(familiarityNeedsTest({ bonus: 0, totalDos: 9 })).toBe(true);
    expect(familiarityNeedsTest({ bonus: 0, totalDos: 10 })).toBe(false);
  });
});
