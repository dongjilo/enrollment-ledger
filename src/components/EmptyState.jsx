import { useCallback } from 'react';
import { useDatasetsStore } from '../hooks/useDatasets.js';

export default function EmptyState({ onError }) {
  const loadFiles = useDatasetsStore(s => s.loadFiles);

  const handleFiles = useCallback(async files => {
    const errors = await loadFiles(files);
    if (errors.length) onError(errors[0]);
  }, [loadFiles, onError]);

  const handleDrop = useCallback(e => {
    e.preventDefault();
    if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md">
        <div className="mb-8">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Enrollment Ledger</h1>
        </div>

        <label
          className="relative block border-2 border-dashed border-slate-200 rounded-xl p-10 text-center cursor-pointer transition-colors hover:border-blue-400 hover:bg-blue-50"
          onDragOver={e => e.preventDefault()}
          onDrop={handleDrop}
        >
          <input
            type="file"
            accept=".csv"
            multiple
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            onChange={e => handleFiles(e.target.files)}
          />
          <p className="text-sm font-semibold text-slate-600">Drop CSV files here or click to browse</p>
        </label>

        <div className="mt-4 bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">How to export from Google Sheets</p>
          <ol className="text-xs text-slate-500 space-y-1 list-decimal list-inside leading-relaxed">
            <li>Open the shared sheet</li>
            <li>File &gt; Download &gt; Comma Separated Values (.csv)</li>
            <li>Drop or select the file above</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
