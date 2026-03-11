import { useState, useRef } from 'react';
import { useProgressStore } from '../hooks/useProgress.js';
import { ordinalYear } from '../utils/ordinalYear.js';
import SubjectTag from './SubjectTag.jsx';

function copyText(text) {
  return navigator.clipboard?.writeText(text).catch(() => {
    const ta = Object.assign(document.createElement('textarea'), {
      value: text, style: 'position:fixed;opacity:0',
    });
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  });
}

export default function StudentCard({ student, isSelected, onSelect, showDataset, subjectNames }) {
  const { progress, toggleFlag, toggleDraft, toggleDone, saveNote, clearFlag } = useProgressStore();
  const p = progress[student.studentId] || {};
  const isDone = !!p.done;
  const isFlagged = !!p.flagged && !isDone;
  const isDraft = !!p.draft && !isDone;

  const [noteSaved, setNoteSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const noteRef = useRef();

  const cardBorder =
    isDone ? 'border-green-200 opacity-60' :
      isFlagged ? 'border-red-300' :
        isDraft ? 'border-yellow-300' :
          'border-slate-200';

  const tagCls =
    isDone ? 'bg-green-50 border-green-200 text-green-700' :
      isFlagged ? 'bg-red-50 border-red-200 text-red-700' :
        isDraft ? 'bg-yellow-50 border-yellow-200 text-yellow-700' :
          'bg-slate-50 border-slate-200 text-slate-600';

  const handleSaveNote = () => {
    saveNote(student.studentId, noteRef.current?.value || '');
    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 1500);
  };

  const handleNoteKeyDown = e => {
    if (e.key === 'Enter') handleSaveNote();
    if (e.key === 'Escape') e.target.blur();
  };

  const handleFlagToggle = () => {
    toggleFlag(student.studentId);
  };

  const handleCopy = () => {
    const text = `${student.fullName} ${student.studentId}`;
    copyText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  const gender = student.gender === 'M' ? 'Male' : student.gender === 'F' ? 'Female' : '';
  const meta = [ordinalYear(student.year), student.program, gender].filter(Boolean).join(' · ');

  return (
    <div className={`bg-white border rounded-xl px-4 py-3 transition-all ${cardBorder}`}>
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <input
          type="checkbox"
          checked={isSelected}
          onChange={e => onSelect(student.studentId, e.target.checked)}
          className="mt-1 shrink-0 rounded cursor-pointer"
        />

        <div className="flex flex-1 items-start justify-between gap-4 flex-wrap min-w-0">
          {/* Left info */}
          <div className="flex-1 min-w-0">
            {/* Name row */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">
                {student.fullName || '—'}
              </span>
              {isDone && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-green-100 text-green-700">Done</span>
              )}
              {!isDone && isFlagged && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-red-100 text-red-700">Flagged</span>
              )}
              {!isDone && isDraft && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-yellow-100 text-yellow-700">Draft</span>
              )}
              {showDataset && (
                <span className="mono text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-400">
                  {student._dsName?.replace(/\.csv$/i, '')}
                </span>
              )}
              <button
                onClick={handleCopy}
                className={`mono text-xs px-2 py-0.5 rounded-md border transition-colors ${copied
                    ? 'bg-green-50 border-green-300 text-green-700'
                    : 'bg-slate-50 border-slate-200 text-slate-400 hover:border-slate-400 hover:text-slate-600'
                  }`}
              >
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>

            {/* Student ID */}
            <div className="mono text-xs text-blue-600 font-medium mt-0.5">
              {student.studentId}
            </div>

            {/* Meta */}
            <div className="text-xs text-slate-400 mt-0.5">{meta}</div>

            {/* Note area — shown when flagged */}
            {isFlagged && (
              <div className="mt-2">
                <div className="flex flex-wrap gap-2 items-center">
                  <input
                    ref={noteRef}
                    type="text"
                    defaultValue={p.note || ''}
                    placeholder="Describe the issue (optional)"
                    maxLength={160}
                    onKeyDown={handleNoteKeyDown}
                    className="flex-1 min-w-40 text-xs border border-red-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-red-400"
                  />
                  <button
                    onClick={handleSaveNote}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors text-white ${noteSaved ? 'bg-green-600 hover:bg-green-700' : 'bg-red-500 hover:bg-red-600'
                      }`}
                  >
                    {noteSaved ? 'Saved' : 'Save Note'}
                  </button>
                  <button
                    onClick={() => clearFlag(student.studentId)}
                    className="text-xs font-semibold px-3 py-1.5 border border-slate-200 text-slate-500 hover:bg-slate-50 rounded-lg transition-colors"
                  >
                    Clear Flag
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right: courses + actions */}
          <div className="flex flex-col items-end gap-2">
            {/* Subject count */}
            <div className="mono text-xs text-slate-400">
              {student.courses.length} subject{student.courses.length !== 1 ? 's' : ''}
            </div>

            {/* Course tags */}
            <div className="flex flex-wrap gap-1 justify-end max-w-sm">
              {student.courses.length > 0
                ? student.courses.map(c => (
                  <SubjectTag
                    key={c}
                    code={c}
                    name={subjectNames[c] || ''}
                    colorCls={tagCls}
                  />
                ))
                : <span className="text-xs text-slate-400 italic">No courses listed</span>
              }
            </div>

            {/* Action buttons */}
            <div className="flex gap-2">
              <button
                onClick={handleFlagToggle}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors ${isFlagged
                    ? 'bg-red-500 text-white border-red-500 hover:bg-white hover:text-red-600'
                    : 'border-red-300 text-red-600 hover:bg-red-50'
                  }`}
              >
                {isFlagged ? 'Flagged' : 'Flag'}
              </button>
              <button
                onClick={() => toggleDraft(student.studentId)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors ${isDraft
                    ? 'bg-yellow-400 text-white border-yellow-400 hover:bg-white hover:text-yellow-600'
                    : 'border-yellow-300 text-yellow-600 hover:bg-yellow-50'
                  }`}
              >
                {isDraft ? 'Draft' : 'Mark Draft'}
              </button>
              <button
                onClick={() => toggleDone(student.studentId)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors ${isDone
                    ? 'bg-green-600 text-white border-green-600 hover:bg-white hover:text-green-700'
                    : 'border-green-300 text-green-700 hover:bg-green-50'
                  }`}
              >
                {isDone ? 'Done' : 'Mark Done'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
