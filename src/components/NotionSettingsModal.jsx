import { useState, useEffect } from 'react';
import { loadNotionConfig, saveNotionConfig } from '../utils/notion.js';

export default function NotionSettingsModal({ onClose }) {
  const [token, setToken] = useState('');
  const [dbId, setDbId]   = useState('');

  useEffect(() => {
    const cfg = loadNotionConfig();
    setToken(cfg.token || '');
    setDbId(cfg.dbId || '');
  }, []);

  const handleSave = () => {
    if (!token.trim() || !dbId.trim()) {
      alert('Both fields are required.');
      return;
    }
    saveNotionConfig({ token: token.trim(), dbId: dbId.trim().replace(/-/g, '') });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Notion Integration</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-lg leading-none">×</button>
        </div>
        <p className="text-xs text-slate-400">
          Your token and database ID are saved locally in your browser and never sent anywhere except Notion.
        </p>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Integration Token</label>
            <input
              type="password"
              value={token}
              placeholder="secret_xxxxxxxxxxxxxxxx"
              onChange={e => setToken(e.target.value)}
              className="w-full mono text-xs border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-400"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Database ID</label>
            <input
              type="text"
              value={dbId}
              placeholder="83fc2f1d184d4cc9be10d1f60136a237"
              onChange={e => setDbId(e.target.value)}
              className="w-full mono text-xs border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-400"
            />
            <p className="text-xs text-slate-400 mt-1">The 32-character ID from your Notion database URL.</p>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            onClick={onClose}
            className="text-xs px-4 py-2 border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="text-xs font-semibold px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
