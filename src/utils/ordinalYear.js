const YEAR_MAP = {
  'first year':  '1st Year',
  'first':       '1st Year',
  'second year': '2nd Year',
  'second':      '2nd Year',
  'third year':  '3rd Year',
  'third':       '3rd Year',
  'fourth year': '4th Year',
  'fourth':      '4th Year',
};

export function ordinalYear(raw) {
  if (!raw) return '';
  return YEAR_MAP[raw.toLowerCase()] || raw;
}

// Used for Notion year level normalization
export const YEAR_LEVEL_MAP = {
  'first year':  'First Year',
  '1st year':    'First Year',
  'second year': 'Second Year',
  '2nd year':    'Second Year',
  'third year':  'Third Year',
  '3rd year':    'Third Year',
  'fourth year': 'Fourth Year',
  '4th year':    'Fourth Year',
};
