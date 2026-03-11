import { useFiltersStore, makePyKey } from '../hooks/useFilters.js';

export default function FilterPanel({ allStudents, allSubjects, subjectNames }) {
  const {
    searchQuery, setSearch,
    statusFilter, setStatusFilter,
    facetProgramYear, toggleFacetProgramYear,
    facetSubject, toggleFacetSubject,
    subjectMode, setSubjectMode,
    subjectSearch, setSubjectSearch,
    clearAllFilters,
    removeProgramYearFilter, removeSubjectFilter,
    getActiveChips,
  } = useFiltersStore();

  const chips = getActiveChips();

  // Build sorted unique (program, year) combos from current view students
  const programYearOptions = (() => {
    const seen = new Map(); // key > { program, year, count }
    allStudents.forEach(s => {
      const key = makePyKey(s.program, s.year);
      if (!seen.has(key)) seen.set(key, { program: s.program, year: s.year, count: 0 });
      seen.get(key).count++;
    });
    return [...seen.entries()]
      .sort(([, a], [, b]) =>
        a.program.localeCompare(b.program) || (a.year || '').localeCompare(b.year || '')
      )
      .map(([key, val]) => ({ key, ...val }));
  })();

  const filteredSubjects = allSubjects.filter(s => {
    if (!subjectSearch) return true;
    const q = subjectSearch.toLowerCase();
    return s.toLowerCase().includes(q) || (subjectNames[s] || '').toLowerCase().includes(q);
  }).slice(0, 40);

  const statusButtons = [
    { id: 'all', label: 'All' },
    { id: 'pending', label: 'Pending' },
    { id: 'paused', label: 'Flagged' },
    { id: 'draft', label: 'Draft' },
    { id: 'done', label: 'Done' },
  ];

  const removeChip = chip => {
    if (chip.type === 'programYear') removeProgramYearFilter(chip.value);
    if (chip.type === 'subject') removeSubjectFilter(chip.value);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
      <input
        type="text"
        value={searchQuery}
        placeholder="Search by name, student number, or course code"
        onChange={e => setSearch(e.target.value)}
        className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder:text-slate-400"
      />

      <div className="space-y-2">
        {/* Program × Year combined */}
        {programYearOptions.length > 0 && (
          <div className="flex items-start gap-2 flex-wrap">
            <span className="text-xs font-semibold text-slate-400 w-16 shrink-0 pt-1">Section</span>
            <div className="flex flex-wrap gap-1.5">
              {programYearOptions.map(({ key, program, year }) => (
                <FacetPill
                  key={key}
                  label={year ? `${program} ${shortYear(year)}` : program}
                  active={facetProgramYear.has(key)}
                  onClick={() => toggleFacetProgramYear(key)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Subject */}
        {allSubjects.length > 0 && (
          <div className="flex items-start gap-2 flex-wrap">
            <span className="text-xs font-semibold text-slate-400 w-16 shrink-0 pt-1">Subject</span>
            <div className="flex flex-wrap gap-1.5">
              <input
                type="text"
                value={subjectSearch}
                placeholder="Type to filter…"
                onChange={e => setSubjectSearch(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-2.5 py-1 w-36 focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-slate-300"
              />
              {filteredSubjects.map(s => (
                <FacetPill
                  key={s}
                  label={s}
                  active={facetSubject.has(s)}
                  tooltip={subjectNames[s] || ''}
                  onClick={() => toggleFacetSubject(s)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Subject mode toggle */}
        {facetSubject.size > 0 && (
          <div className="flex items-center gap-2 pl-[4.5rem]">
            <span className="text-xs text-slate-400">Subject filter mode:</span>
            <div className="flex border border-slate-200 rounded-lg overflow-hidden">
              <button
                onClick={() => setSubjectMode('include')}
                className={`text-xs font-semibold px-3 py-1 transition-colors ${subjectMode === 'include' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-50'
                  }`}
              >
                Show only
              </button>
              <button
                onClick={() => setSubjectMode('exclude')}
                className={`text-xs font-semibold px-3 py-1 transition-colors ${subjectMode === 'exclude' ? 'bg-red-500 text-white' : 'text-slate-500 hover:bg-slate-50'
                  }`}
              >
                Hide
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Active chips */}
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {chips.map(chip => (
            <span
              key={chip.key}
              className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200"
            >
              {chip.label}
              <button onClick={() => removeChip(chip)} className="hover:text-red-500 font-bold leading-none">×</button>
            </span>
          ))}
        </div>
      )}

      {/* Status + clear */}
      <div className="flex flex-wrap gap-2 items-center pt-1 border-t border-slate-100">
        <div className="flex border border-slate-200 rounded-lg overflow-hidden divide-x divide-slate-200">
          {statusButtons.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setStatusFilter(id)}
              className={`text-xs font-semibold px-3 py-2 transition-colors ${statusFilter === id ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-50'
                }`}
            >
              {label}
            </button>
          ))}
        </div>
        <button onClick={clearAllFilters} className="text-xs text-slate-400 hover:text-slate-600 transition-colors">
          Clear filters
        </button>
      </div>
    </div>
  );
}

function FacetPill({ label, active, onClick, tooltip }) {
  return (
    <button
      title={tooltip}
      onClick={onClick}
      className={`text-xs font-medium px-2.5 py-1 rounded-lg border transition-colors ${active
          ? 'bg-blue-600 text-white border-blue-600'
          : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:text-blue-600'
        }`}
    >
      {label}
    </button>
  );
}

const YEAR_SHORT = {
  'first year': '1ST YR',
  'second year': '2ND YR',
  'third year': '3RD YR',
  'fourth year': '4TH YR',
};

function shortYear(raw) {
  return YEAR_SHORT[(raw || '').toLowerCase()] || raw.toUpperCase();
}
