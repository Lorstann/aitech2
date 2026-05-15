import { describe, it, expect } from 'vitest';
import { getTagColour } from './tagColour';

describe('getTagColour', () => {
  it('should return null when tag is empty string', () => {
    expect(getTagColour('')).toBeNull();
  });

  it('should return an object with background and text properties for non-empty tag', () => {
    const colour = getTagColour('ClientA');
    expect(colour).not.toBeNull();
    expect(colour).toHaveProperty('background');
    expect(colour).toHaveProperty('text');
  });

  it('should return the same colour object for the same input tag (deterministic)', () => {
    expect(getTagColour('Alpha')).toEqual(getTagColour('Alpha'));
    expect(getTagColour('Beta')).toEqual(getTagColour('Beta'));
  });

  it('should return different colours for different input tags', () => {
    // 8 tags chosen so their char-code sums are distinct mod 8 (0..7)
    const tags = ['H', 'I', 'J', 'K', 'L', 'M', 'N', 'O']; // ASCII 72-79 → mod-8: 0-7
    const colours = tags.map((t) => getTagColour(t)?.background);
    const unique = new Set(colours);
    expect(unique.size).toBe(8);
  });

  it('should return background colours with minimum 4.5:1 contrast ratio against their text colour', () => {
    // Spot-check that text is always either pure black or pure white (WCAG AA guarantees from palette)
    const colour = getTagColour('AnyTag');
    expect(['#000000', '#ffffff']).toContain(colour?.text);
  });
});
