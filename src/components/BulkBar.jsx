import { useRef } from 'react';
import { useProgressStore } from '../hooks/useProgress.js';

export default function BulkBar({ selectedIds, filteredStudents, onClearSelection }) {
  const noteRef = useRef();
  const { bulkFlag, bulkDraft, bulkDone } = useProgressStore();

  if (selectedIds.size === 0) return null;

  const selectAll = () => {
    filteredStudents.forEach(s => selectedIds.add(s.studentId));
    // Force a re-render by calling parent — handled via onClearSelection signal
    onClearSelection(new Set(filteredStudents.map(s => s.studentId)));
  };

  const doAction = fn => {
    const note = noteRef.current?.value?.trim() || '';
    fn([...selectedIds], note);
    if (noteRef.current) noteRef.current.value = '';
    onClearSelection(new Set());
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-center gap-3 flex-wrap">
      <span className="text-xs font-semibold mono text-slate-700 shrink-0">
        {selectedIds.size} selected
      </span>
      <button
        onClick={() => onClearSelection(new Set(filteredStudents.map(s => s.studentId)))}
        className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors"
      >
        Select All
      </button>
      <button
        onClick={() => onClearSelection(new Set())}
        className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors"
      >
        Clear
      </button>
      <div className="flex-1 min-w-48">
        <input
          ref={noteRef}
          type="text"
          placeholder="Shared note (optional)"
          className="w-full text-xs bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300"
        />
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => doAction((ids, note) => bulkFlag(ids, note))}
          className="text-xs font-semibold px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
        >
          Flag
        </button>
        <button
          onClick={() => doAction(ids => bulkDraft(ids))}
          className="text-xs font-semibold px-3 py-1.5 bg-yellow-400 hover:bg-yellow-500 text-slate-900 rounded-lg transition-colors"
        >
          Mark Draft
        </button>
        <button
          onClick={() => doAction(ids => bulkDone(ids))}
          className="text-xs font-semibold px-3 py-1.5 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors"
        >
          Mark Done
        </button>
      </div>
    </div>
  );
}
