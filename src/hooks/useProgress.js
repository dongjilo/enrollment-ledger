import { create } from 'zustand';

const STORAGE_KEY = 'enrollmentLedger_v4';

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const data = JSON.parse(raw);
    if (data.v === 2) {
      return data.progress || {};
    }
    // Migrate from old single-status format
    const old = data.progress || data || {};
    const migrated = {};
    for (const [id, p] of Object.entries(old)) {
      migrated[id] = {
        flagged: p.status === 'paused',
        draft:   p.status === 'draft',
        done:    p.status === 'done',
        note:    p.note || '',
      };
    }
    return migrated;
  } catch {
    return {};
  }
}

function persist(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ progress, v: 2 }));
  } catch {}
}

export const useProgressStore = create((set, get) => ({
  progress: loadFromStorage(),

  setProgress(studentId, patch) {
    const next = {
      ...get().progress,
      [studentId]: { ...(get().progress[studentId] || {}), ...patch },
    };
    persist(next);
    set({ progress: next });
  },

  saveNote(studentId, note) {
    get().setProgress(studentId, { note: note.trim() });
  },

  toggleFlag(studentId) {
    const cur = get().progress[studentId] || {};
    if (cur.flagged) {
      get().setProgress(studentId, { flagged: false, note: '' });
    } else {
      get().setProgress(studentId, { flagged: true });
    }
  },

  clearFlag(studentId) {
    get().setProgress(studentId, { flagged: false, note: '' });
  },

  toggleDraft(studentId) {
    const cur = get().progress[studentId] || {};
    get().setProgress(studentId, { draft: !cur.draft });
  },

  toggleDone(studentId) {
    const cur = get().progress[studentId] || {};
    get().setProgress(studentId, { done: !cur.done });
  },

  bulkFlag(ids, note) {
    const next = { ...get().progress };
    ids.forEach(id => {
      next[id] = { ...(next[id] || {}), flagged: true, ...(note ? { note } : {}) };
    });
    persist(next);
    set({ progress: next });
  },

  bulkDraft(ids) {
    const next = { ...get().progress };
    ids.forEach(id => {
      next[id] = { ...(next[id] || {}), draft: true };
    });
    persist(next);
    set({ progress: next });
  },

  bulkDone(ids) {
    const next = { ...get().progress };
    ids.forEach(id => {
      next[id] = { ...(next[id] || {}), done: true };
    });
    persist(next);
    set({ progress: next });
  },

  resetProgress() {
    persist({});
    set({ progress: {} });
  },
}));
