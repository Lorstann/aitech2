interface TagColour {
  /** WCAG-AA–compliant background colour (hex). */
  background: string;
  /** Contrasting text colour: either '#000000' or '#ffffff'. */
  text: string;
}

/** 8-slot WCAG-AA palette (background / text). */
const PALETTE: TagColour[] = [
  { background: '#1a56db', text: '#ffffff' }, // blue
  { background: '#057a55', text: '#ffffff' }, // green
  { background: '#9061f9', text: '#ffffff' }, // purple
  { background: '#e3a008', text: '#000000' }, // amber
  { background: '#e02424', text: '#ffffff' }, // red
  { background: '#0694a2', text: '#ffffff' }, // teal
  { background: '#d61f69', text: '#ffffff' }, // pink
  { background: '#6875f5', text: '#ffffff' }, // indigo
];

/**
 * Maps a project tag string to a deterministic WCAG-AA colour pair.
 * Returns `null` for empty strings.
 */
export const getTagColour = (tag: string): TagColour | null => {
  if (tag.length === 0) return null;
  let sum = 0;
  for (let i = 0; i < tag.length; i++) {
    sum += tag.charCodeAt(i);
  }
  return PALETTE[sum % PALETTE.length];
};
