import { create } from 'zustand';

export const useFiltersStore = create((set, get) => ({
  searchQuery: '',
  statusFilter: 'all',     // 'all' | 'pending' | 'paused' | 'draft' | 'done'
  facetProgramYear: new Set(), // composite keys: "PROGRAM|||YEAR"
  facetSubject: new Set(),
  subjectMode: 'include', // 'include' | 'exclude'
  subjectSearch: '',

  setSearch(q) {
    set({ searchQuery: q });
  },

  setStatusFilter(val) {
    set({ statusFilter: val });
  },

  toggleFacetProgramYear(key) {
    const s = new Set(get().facetProgramYear);
    s.has(key) ? s.delete(key) : s.add(key);
    set({ facetProgramYear: s });
  },

  toggleFacetSubject(val) {
    const s = new Set(get().facetSubject);
    s.has(val) ? s.delete(val) : s.add(val);
    set({ facetSubject: s });
  },

  setSubjectMode(mode) {
    set({ subjectMode: mode });
  },

  setSubjectSearch(q) {
    set({ subjectSearch: q });
  },

  removeProgramYearFilter(key) {
    const s = new Set(get().facetProgramYear);
    s.delete(key);
    set({ facetProgramYear: s });
  },

  removeSubjectFilter(val) {
    const s = new Set(get().facetSubject);
    s.delete(val);
    set({ facetSubject: s });
  },

  clearAllFilters() {
    set({
      searchQuery: '',
      statusFilter: 'all',
      facetProgramYear: new Set(),
      facetSubject: new Set(),
      subjectMode: 'include',
      subjectSearch: '',
    });
  },

  getActiveChips() {
    const { facetProgramYear, facetSubject, subjectMode } = get();
    const chips = [];
    facetProgramYear.forEach(key => chips.push({
      key: `py:${key}`,
      label: pyKeyToLabel(key),
      type: 'programYear',
      value: key,
    }));
    facetSubject.forEach(v => chips.push({
      key: `subj:${v}`,
      label: `${subjectMode === 'exclude' ? 'Not ' : ''}${v}`,
      type: 'subject',
      value: v,
    }));
    return chips;
  },
}));

// "BEED|||Second Year" > "BEED 2ND YR", "BSNED|||" > "BSNED"
export function makePyKey(program, year) {
  return `${program}|||${year || ''}`;
}

export function pyKeyToLabel(key) {
  const [program, year] = key.split('|||');
  return year ? `${program} ${shortYear(year)}` : program;
}

const YEAR_SHORT = {
  'first year': '1ST YR',
  'second year': '2ND YR',
  'third year': '3RD YR',
  'fourth year': '4TH YR',
};

function shortYear(raw) {
  return YEAR_SHORT[raw.toLowerCase()] || raw.toUpperCase();
}
