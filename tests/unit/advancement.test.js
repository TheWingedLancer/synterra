import { describe, expect, it } from 'vitest';
import {
  attributeAdvanceCost,
  costOfNextPoint,
  learningByDoing,
  prerequisitesMet,
  trainingCost,
  unlockCost,
} from '../../module/helpers/advancement.js';

describe('trainingCost', () => {
  it('matches the running totals in Chapter 13', () => {
    expect(trainingCost(0, 10)).toBe(20);
    expect(trainingCost(0, 20)).toBe(50);
    expect(trainingCost(0, 30)).toBe(90);
    expect(trainingCost(0, 40)).toBe(140);
    expect(trainingCost(0, 50)).toBe(200);
    expect(trainingCost(0, 60)).toBe(270);
    expect(trainingCost(0, 70)).toBe(350);
  });

  it('charges the bracket of the current training', () => {
    expect(costOfNextPoint(19)).toBe(3);
    expect(costOfNextPoint(20)).toBe(4);
  });

  it('stops at +70', () => {
    expect(() => trainingCost(65, 71)).toThrow(RangeError);
    expect(() => costOfNextPoint(70)).toThrow(RangeError);
  });
});

describe('unlockCost', () => {
  it('charges 5, 10 or 20 XP by Era distance', () => {
    expect(unlockCost('signal', 'signal')).toEqual({ xp: 5, adapted: false });
    expect(unlockCost('signal', 'universal')).toEqual({ xp: 5, adapted: false });
    expect(unlockCost('iron', 'signal')).toEqual({ xp: 10, adapted: false });
    expect(unlockCost('iron', 'lattice')).toEqual({ xp: 20, adapted: true });
  });

  it('applies Quick Study, minimum 5', () => {
    expect(unlockCost('iron', 'lattice', { quickStudy: true }).xp).toBe(15);
    expect(unlockCost('iron', 'iron', { quickStudy: true }).xp).toBe(5);
  });

  it('halves language costs with Polyglot', () => {
    expect(unlockCost('iron', 'signal', { polyglot: true, language: true }).xp).toBe(5);
    expect(unlockCost('iron', 'signal', { polyglot: true }).xp).toBe(10);
  });
});

describe('attributeAdvanceCost', () => {
  it('is 15 XP for the first five advances and 20 XP for the next five', () => {
    expect(attributeAdvanceCost(0)).toBe(15);
    expect(attributeAdvanceCost(4)).toBe(15);
    expect(attributeAdvanceCost(5)).toBe(20);
    expect(() => attributeAdvanceCost(10)).toThrow(RangeError);
  });
});

describe('learningByDoing', () => {
  it('gives +2 when the roll is over the rating', () => {
    expect(learningByDoing(71, 70)).toBe(2);
    expect(learningByDoing(70, 70)).toBe(0);
  });
});

describe('prerequisitesMet', () => {
  const attrs = { agi: 30, res: 40 };
  const skills = { acrobatics: 20, hermetic: 10 };
  const attribute = (key) => attrs[key] ?? 0;
  const training = (key) => skills[key] ?? null;

  it('needs every ungrouped prerequisite', () => {
    const list = [
      { type: 'attribute', key: 'res', min: 35 },
      { type: 'skill', key: 'acrobatics', min: 20 },
    ];
    expect(prerequisitesMet(list, attribute, training)).toBe(true);
    expect(prerequisitesMet([...list, { type: 'attribute', key: 'agi', min: 35 }], attribute, training)).toBe(false);
  });

  it('accepts any one prerequisite in a group', () => {
    const kipUp = [
      { type: 'attribute', key: 'agi', min: 35, group: 'a' },
      { type: 'skill', key: 'acrobatics', min: 20, group: 'a' },
    ];
    expect(prerequisitesMet(kipUp, attribute, training)).toBe(true);
    const manaVessel = [
      { type: 'attribute', key: 'res', min: 35 },
      { type: 'skill', key: 'hermetic', min: 15, group: 'tradition' },
      { type: 'skill', key: 'runic', min: 15, group: 'tradition' },
    ];
    expect(prerequisitesMet(manaVessel, attribute, training)).toBe(false);
  });

  it('treats a missing skill as unmet even at +0', () => {
    expect(prerequisitesMet([{ type: 'skill', key: 'stealth', min: 0 }], attribute, training)).toBe(false);
  });
});
