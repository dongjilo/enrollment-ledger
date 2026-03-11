import { useState, useEffect, useRef } from 'react';
import { useProgressStore } from '../hooks/useProgress.js';
import { useDatasetsStore } from '../hooks/useDatasets.js';
import {
  loadNotionConfig,
  queryExistingEntries,
  sendStudentToNotion,
  FLAG_CATEGORIES,
} from '../utils/notion.js';
import { ordinalYear, YEAR_LEVEL_MAP } from '../utils/ordinalYear.js';

export default function NotionExportModal({ onClose }) {
  const progress   = useProgressStore(s => s.progress);
  const getViewStudents = useDatasetsStore(s => s.getViewStudents);

  const [batch, setBatch]           = useState('Batch 1');
  const [status, setStatus]         = useState('');
  const [sending, setSending]       = useState(false);
  const [existingMap, setExisting]  = useState(null); // { [name]: pageId }
  const [loadError, setLoadError]   = useState('');

  // Per-student state: { [studentId]: { action: 'send'|'skip'|'overwrite', reason, cats } }
  const [studentSettings, setStudentSettings] = useState({});

  const flaggedStudents = getViewStudents().filter(s =>
    progress[s.studentId]?.flagged && !progress[s.studentId]?.done
  );

  // Load existing Notion entries on open
  useEffect(() => {
    const cfg = loadNotionConfig();
    if (!cfg.token || !cfg.dbId) {
      setLoadError('Configure your Notion integration in Settings first.');
      return;
    }

    setStatus('Checking Notion for existing entries…');
    queryExistingEntries(cfg)
      .then(map => {
        setExisting(map);
        setStatus('');

        // Initialize per-student settings
        const init = {};
        flaggedStudents.forEach(s => {
          const inNotion = !!map[s.fullName];
          init[s.studentId] = {
            action: inNotion ? 'skip' : 'send',
            reason: progress[s.studentId]?.note || '',
            cats:   [],
          };
        });
        setStudentSettings(init);
      })
      .catch(e => {
        setLoadError(`Failed to query Notion: ${e.message}`);
        setStatus('');
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateStudent = (id, patch) => {
    setStudentSettings(prev => ({
      ...prev,
      [id]: { ...prev[id], ...patch },
    }));
  };

  const handleSend = async () => {
    const cfg = loadNotionConfig();
    if (!cfg.token || !cfg.dbId) {
      alert('Configure your Notion integration in Settings first.');
      return;
    }

    setSending(true);
    let ok = 0, skipped = 0, fail = 0;
    const errors = [];

    for (let i = 0; i < flaggedStudents.length; i++) {
      const s = flaggedStudents[i];
      const ss = studentSettings[s.studentId] || {};

      if (ss.action === 'skip') {
        skipped++;
        setStatus(`Sending… ${ok + skipped + fail} / ${flaggedStudents.length}`);
        continue;
      }

      const isOverwrite = ss.action === 'overwrite';
      const existingPageId = existingMap?.[s.fullName];
      const yearNorm = YEAR_LEVEL_MAP[(s.year || '').toLowerCase()] || s.year || '';

      try {
        await sendStudentToNotion({
          cfg,
          student: s,
          existingPageId,
          isOverwrite,
          flagReason: ss.reason || '',
          flagCategories: ss.cats || [],
          batch,
          yearNorm,
        });
        ok++;
      } catch (e) {
        fail++;
        errors.push(`${s.fullName}: ${e.message}`);
      }

      setStatus(`Sending… ${ok + skipped + fail} / ${flaggedStudents.length}`);
    }

    setSending(false);

    if (fail === 0) {
      const parts = [];
      if (ok)      parts.push(`${ok} sent`);
      if (skipped) parts.push(`${skipped} skipped`);
      setStatus(parts.join(', ') + '.');
    } else {
      setStatus(`${ok} sent, ${skipped} skipped, ${fail} failed.`);
      console.error('Notion export errors:', errors);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Send Flagged Students to Notion</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {flaggedStudents.length} flagged student{flaggedStudents.length !== 1 ? 's' : ''}
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-lg leading-none">×</button>
        </div>

        {/* Batch */}
        <div className="px-6 py-4 border-b border-slate-100">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Batch</label>
          <div className="flex gap-2">
            {['Batch 1', 'Batch 2', 'Batch 3'].map(b => (
              <button
                key={b}
                onClick={() => setBatch(b)}
                className={`text-xs font-semibold px-4 py-2 rounded-lg border transition-colors ${
                  batch === b
                    ? 'bg-slate-800 text-white border-slate-800'
                    : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>

        {/* Error or student list */}
        <div className="overflow-y-auto flex-1 px-6 py-3 space-y-3">
          {loadError ? (
            <p className="text-sm text-red-500 py-4">{loadError}</p>
          ) : existingMap === null ? (
            <p className="text-xs text-slate-400 py-4">Checking Notion for existing entries…</p>
          ) : flaggedStudents.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">No flagged students to export.</p>
          ) : (
            flaggedStudents.map(s => {
              const ss = studentSettings[s.studentId] || {};
              const inNotion = !!existingMap[s.fullName];
              return (
                <ExportStudentRow
                  key={s.studentId}
                  student={s}
                  inNotion={inNotion}
                  settings={ss}
                  onChange={patch => updateStudent(s.studentId, patch)}
                />
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between gap-4">
          <p className="text-xs text-slate-400">{status}</p>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="text-xs px-4 py-2 border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              disabled={sending || !!loadError || flaggedStudents.length === 0}
              onClick={handleSend}
              className="text-xs font-semibold px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white rounded-lg transition-colors"
            >
              {sending ? 'Sending…' : 'Send to Notion'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

function ExportStudentRow({ student, inNotion, settings, onChange }) {
  const { action, reason, cats } = settings;

  const toggleCat = cat => {
    const next = cats.includes(cat) ? cats.filter(c => c !== cat) : [...cats, cat];
    onChange({ cats: next });
  };

  return (
    <div className="border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">{student.fullName}</p>
          <p className="text-xs text-slate-400 mono mt-0.5">
            {student.studentId} · {ordinalYear(student.year)} {student.program}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {inNotion && (
            <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-yellow-100 text-yellow-700">
              Already in Notion
            </span>
          )}
          {inNotion && (
            <div className="flex border border-slate-200 rounded-lg overflow-hidden">
              <button
                onClick={() => onChange({ action: 'skip' })}
                className={`text-xs font-semibold px-3 py-1 transition-colors ${
                  action === 'skip' ? 'bg-slate-700 text-white' : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                Skip
              </button>
              <button
                onClick={() => onChange({ action: 'overwrite' })}
                className={`text-xs font-semibold px-3 py-1 transition-colors ${
                  action === 'overwrite' ? 'bg-slate-700 text-white' : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                Overwrite
              </button>
            </div>
          )}
        </div>
      </div>

      {action !== 'skip' && (
        <>
          <input
            type="text"
            value={reason}
            placeholder="Flag reason (optional)"
            onChange={e => onChange({ reason: e.target.value })}
            className="w-full text-xs border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-400 placeholder:text-slate-300"
          />
          <div className="flex flex-wrap gap-1.5">
            {FLAG_CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => toggleCat(cat)}
                className={`text-xs font-medium px-2.5 py-1 rounded-lg border transition-colors ${
                  cats.includes(cat)
                    ? 'bg-slate-700 text-white border-slate-700'
                    : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
