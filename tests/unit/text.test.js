import { describe, expect, it } from 'vitest';
import { slugify } from '../../module/helpers/text.js';

describe('slugify', () => {
  it('makes kebab-case keys from item names', () => {
    expect(slugify('Medicine (Signal)')).toBe('medicine-signal');
    expect(slugify('Jack of All Worlds')).toBe('jack-of-all-worlds');
    expect(slugify('  Rune of Strength! ')).toBe('rune-of-strength');
    expect(slugify('Café Lore')).toBe('cafe-lore');
  });
});
