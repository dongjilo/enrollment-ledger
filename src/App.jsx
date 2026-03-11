import { useState, useMemo, useCallback } from 'react';
import { useDatasetsStore } from './hooks/useDatasets.js';
import { useProgressStore } from './hooks/useProgress.js';
import { useFiltersStore, makePyKey } from './hooks/useFilters.js';
import { ordinalYear } from './utils/ordinalYear.js';

import EmptyState from './components/EmptyState.jsx';
import Header from './components/Header.jsx';
import StatBar from './components/StatBar.jsx';
import FilterPanel from './components/FilterPanel.jsx';
import BulkBar from './components/BulkBar.jsx';
import StudentCard from './components/StudentCard.jsx';
import NotionSettingsModal from './components/NotionSettingsModal.jsx';
import NotionExportModal from './components/NotionExportModal.jsx';

export default function App() {
  const datasets = useDatasetsStore(s => s.datasets);
  const activeDataset = useDatasetsStore(s => s.activeDataset);
  const subjectNames = useDatasetsStore(s => s.subjectNames);
  const getViewStudents = useDatasetsStore(s => s.getViewStudents);

  const progress = useProgressStore(s => s.progress);

  const {
    searchQuery, statusFilter,
    facetProgramYear, facetSubject, subjectMode,
  } = useFiltersStore();

  const [selectedIds, setSelectedIds] = useState(new Set());
  const [showSettings, setShowSettings] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [copyBtnText, setCopyBtnText] = useState(null); // transient feedback

  // ── Derived data ──────────────────────────────────────────────────
  const viewStudents = useMemo(() => getViewStudents(), [
    // eslint-disable-next-line react-hooks/exhaustive-deps
    datasets, activeDataset,
  ]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return viewStudents.filter(s => {
      const p = progress[s.studentId] || {};
      const matchSearch = !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q) ||
        s.courses.some(c => c.toLowerCase().includes(q) || (subjectNames[c] || '').toLowerCase().includes(q)) ||
        s.program.toLowerCase().includes(q);
      const matchProgramYear = facetProgramYear.size === 0 ||
        facetProgramYear.has(makePyKey(s.program, s.year));
      const matchSubject = facetSubject.size === 0
        ? true
        : subjectMode === 'include'
          ? s.courses.some(c => facetSubject.has(c))
          : !s.courses.some(c => facetSubject.has(c));
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'done' && p.done) ||
        (statusFilter === 'paused' && p.flagged && !p.done) ||
        (statusFilter === 'draft' && p.draft && !p.done) ||
        (statusFilter === 'pending' && !p.flagged && !p.draft && !p.done);
      return matchSearch && matchProgramYear && matchSubject && matchStatus;
    });
  }, [viewStudents, progress, searchQuery, statusFilter, facetProgramYear, facetSubject, subjectMode, subjectNames]);

  const stats = useMemo(() => {
    const all = viewStudents;
    return {
      total: all.length,
      done: all.filter(s => progress[s.studentId]?.done).length,
      flagged: all.filter(s => !progress[s.studentId]?.done && progress[s.studentId]?.flagged).length,
      draft: all.filter(s => !progress[s.studentId]?.done && progress[s.studentId]?.draft).length,
      pending: all.filter(s => !progress[s.studentId]?.done && !progress[s.studentId]?.flagged && !progress[s.studentId]?.draft).length,
    };
  }, [viewStudents, progress]);

  const allSubjects = useMemo(() =>
    [...new Set(viewStudents.flatMap(s => s.courses).filter(Boolean))].sort(),
    [viewStudents]
  );

  const showDataset = activeDataset === 'all' && datasets.length > 1;

  // ── Selection ─────────────────────────────────────────────────────
  const handleSelect = useCallback((id, checked) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      checked ? next.add(id) : next.delete(id);
      return next;
    });
  }, []);

  // Called by BulkBar to replace selection
  const handleSetSelection = useCallback(newSet => {
    setSelectedIds(newSet);
  }, []);

  // ── Copy flagged ──────────────────────────────────────────────────
  const copyFlagged = useCallback(() => {
    const useSelected = selectedIds.size > 0;
    const pool = useSelected
      ? viewStudents.filter(s => selectedIds.has(s.studentId))
      : viewStudents.filter(s => progress[s.studentId]?.flagged && !progress[s.studentId]?.done);

    if (!pool.length) return;

    const now = new Date();
    const date = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}-${String(now.getFullYear()).slice(-2)}`;
    const label = useSelected ? 'SELECTED STUDENTS' : 'FLAGGED STUDENTS';
    const lines = [`${label} - ${date}`, ''];
    pool.forEach(s => {
      const note = progress[s.studentId]?.note || '';
      const identity = [s.fullName, [ordinalYear(s.year), s.program].filter(Boolean).join(' ')].filter(Boolean).join(', ');
      lines.push(note ? `${identity} - ${note}` : identity);
    });

    const text = lines.join('\n');
    const copy = navigator.clipboard?.writeText
      ? navigator.clipboard.writeText(text)
      : new Promise((res, rej) => {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
        document.body.appendChild(ta);
        ta.focus(); ta.select();
        document.execCommand('copy') ? res() : rej();
        document.body.removeChild(ta);
      });

    copy.then(() => {
      setCopyBtnText(`Copied (${pool.length})`);
      setTimeout(() => setCopyBtnText(null), 2000);
    });
  }, [selectedIds, viewStudents, progress]);

  // ── Empty state ───────────────────────────────────────────────────
  if (datasets.length === 0) {
    return <EmptyState onError={msg => alert(msg)} />;
  }

  return (
    <>
      <Header
        onCopyFlagged={copyFlagged}
        onOpenExport={() => setShowExport(true)}
        onOpenSettings={() => setShowSettings(true)}
        selectedIds={selectedIds}
      />

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        <StatBar stats={stats} />

        <FilterPanel
          allStudents={viewStudents}
          allSubjects={allSubjects}
          subjectNames={subjectNames}
        />

        <BulkBar
          selectedIds={selectedIds}
          filteredStudents={filteredStudents}
          onClearSelection={handleSetSelection}
        />

        <p className="text-xs text-slate-400 mono text-right px-1">
          {filteredStudents.length} of {viewStudents.length} shown
        </p>

        {filteredStudents.length === 0 ? (
          <div className="text-center py-20 text-sm text-slate-400">
            No students match the current filters.
          </div>
        ) : (
          <div className="space-y-2">
            {filteredStudents.map(s => (
              <StudentCard
                key={`${s._dsId}-${s.studentId}`}
                student={s}
                isSelected={selectedIds.has(s.studentId)}
                onSelect={handleSelect}
                showDataset={showDataset}
                subjectNames={subjectNames}
              />
            ))}
          </div>
        )}
      </div>

      {showSettings && <NotionSettingsModal onClose={() => setShowSettings(false)} />}
      {showExport && <NotionExportModal onClose={() => setShowExport(false)} />}
    </>
  );
}
