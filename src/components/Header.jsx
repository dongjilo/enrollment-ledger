import { useRef } from 'react';
import { useDatasetsStore } from '../hooks/useDatasets.js';
import { useProgressStore } from '../hooks/useProgress.js';
import DatasetTabs from './DatasetTabs.jsx';

export default function Header({ onCopyFlagged, onOpenExport, onOpenSettings, selectedIds }) {
  const fileInputRef = useRef();
  const { datasets, loadFiles, getViewStudents } = useDatasetsStore();
  const resetProgress = useProgressStore(s => s.resetProgress);

  const dsCount = datasets.length;
  const totalCount = getViewStudents().length;

  const handleFiles = async files => {
    await loadFiles(files);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleReset = () => {
    if (window.confirm('Clear all progress marks? This cannot be undone.')) {
      resetProgress();
    }
  };

  return (
    <div className="sticky top-0 z-20 bg-white border-b border-slate-200">
      <div className="max-w-4xl mx-auto px-4">
        <div className="flex items-center justify-between h-14 gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-sm font-bold tracking-tight text-slate-900 shrink-0">Enrollment Ledger</h1>
            <span className="mono text-xs text-slate-400 truncate">
              {dsCount} file{dsCount !== 1 ? 's' : ''} · {totalCount} student{totalCount !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleReset}
              className="text-xs text-slate-500 px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Reset Progress
            </button>
            <CopyFlaggedButton onClick={onCopyFlagged} selectedIds={selectedIds} />
            <button
              onClick={onOpenExport}
              className="text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg transition-colors"
            >
              Send to Notion
            </button>
            <button
              onClick={onOpenSettings}
              title="Notion settings"
              className="text-xs text-slate-500 px-2.5 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              ⚙
            </button>
            <label className="cursor-pointer">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                multiple
                className="hidden"
                onChange={e => handleFiles(e.target.files)}
              />
              <span className="block text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-lg transition-colors">
                + Add CSV
              </span>
            </label>
          </div>
        </div>
        <DatasetTabs />
      </div>
    </div>
  );
}

function CopyFlaggedButton({ onClick, selectedIds }) {
  return (
    <button
      onClick={onClick}
      className="text-xs font-semibold text-red-700 px-3 py-1.5 border border-red-300 rounded-lg hover:bg-red-50 transition-colors"
    >
      {selectedIds.size > 0 ? `Copy Selected (${selectedIds.size})` : 'Copy Flagged'}
    </button>
  );
}
