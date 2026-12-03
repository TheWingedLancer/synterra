import { describe, expect, it } from 'vitest';
import { isLoose, reloadPlan, roundsLeft, shotPlan, takeRounds } from '../../module/helpers/ammo.js';

const stack = (quantity, value, max) => ({ quantity, uses: { value, max } });

describe('roundsLeft and takeRounds', () => {
  it('counts full units plus the open one', () => {
    expect(roundsLeft(stack(2, 5, 20))).toBe(25);
    expect(roundsLeft(stack(1, null, 3))).toBe(3);
    expect(roundsLeft(stack(0, 3, 3))).toBe(0);
  });

  it('opens the next unit when the current one runs out', () => {
    expect(takeRounds(stack(2, 1, 3), 1)).toEqual({ quantity: 1, value: 3 });
    expect(takeRounds(stack(2, 5, 20), 3)).toEqual({ quantity: 2, value: 2 });
    expect(takeRounds(stack(1, 1, 3), 2)).toEqual({ quantity: 0, value: 0 });
  });
});

describe('reloadPlan', () => {
  it('swaps a whole magazine or cell for one use of the stack', () => {
    expect(reloadPlan({ kind: 'magazine', capacity: 15, loaded: 4 }, 3)).toEqual({
      allowed: true,
      take: 1,
      loaded: 15,
    });
    expect(reloadPlan({ kind: 'elementalCell', capacity: 8, loaded: 0 }, 1)).toEqual({
      allowed: true,
      take: 1,
      loaded: 8,
    });
  });

  it('tops up loose rounds as far as the stack allows', () => {
    expect(reloadPlan({ kind: 'shells', capacity: 5, loaded: 2 }, 10)).toEqual({ allowed: true, take: 3, loaded: 5 });
    expect(reloadPlan({ kind: 'shells', capacity: 5, loaded: 2 }, 1)).toEqual({ allowed: true, take: 1, loaded: 3 });
    expect(reloadPlan({ kind: 'bolts', capacity: 1, loaded: 1 }, 10).reason).toBe('Full');
  });

  it('refuses with no ammo or nothing to load', () => {
    expect(reloadPlan({ kind: 'magazine', capacity: 15, loaded: 0 }, 0).reason).toBe('NoAmmo');
    expect(reloadPlan({ kind: 'arrows', capacity: 0, loaded: 0 }, 20).reason).toBe('NoMagazine');
  });
});

describe('shotPlan', () => {
  it('uses loaded rounds and stops when empty', () => {
    expect(shotPlan({ kind: 'magazine', capacity: 30, loaded: 3, perShot: 1 }, 0)).toEqual({
      allowed: true,
      loaded: 2,
      take: 0,
    });
    expect(shotPlan({ kind: 'magazine', capacity: 30, loaded: 0, perShot: 1 }, 3).reason).toBe('Empty');
  });

  it('draws arrows straight from the quiver', () => {
    expect(shotPlan({ kind: 'arrows', capacity: 0, loaded: 0, perShot: 1 }, 20)).toEqual({
      allowed: true,
      loaded: 0,
      take: 1,
    });
    expect(shotPlan({ kind: 'arrows', capacity: 0, loaded: 0, perShot: 1 }, 0).reason).toBe('NoAmmo');
  });

  it("doesn't count weapons with no ammo or an untracked charge", () => {
    expect(shotPlan({ kind: null, capacity: 0, loaded: 0, perShot: 1 }, 0).allowed).toBe(true);
    expect(shotPlan({ kind: 'powerPack', capacity: 0, loaded: 0, perShot: 1 }, 0).allowed).toBe(true);
  });

  it('knows which kinds are loose', () => {
    expect(isLoose('shells')).toBe(true);
    expect(isLoose('magazine')).toBe(false);
  });
});
