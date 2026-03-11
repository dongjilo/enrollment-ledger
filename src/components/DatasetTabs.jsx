import { useDatasetsStore } from '../hooks/useDatasets.js';

export default function DatasetTabs() {
  const { datasets, activeDataset, setActiveDataset, removeDataset } = useDatasetsStore();
  const allCount = datasets.flatMap(d => d.students).length;

  const tabCls = active =>
    `flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold cursor-pointer whitespace-nowrap border-b-2 transition-colors ${
      active
        ? 'border-blue-600 text-blue-600'
        : 'border-transparent text-slate-400 hover:text-slate-700'
    }`;

  const handleRemove = (e, ds) => {
    e.stopPropagation();
    if (!window.confirm(`Remove "${ds.name}"?`)) return;
    removeDataset(ds.id);
  };

  return (
    <div className="flex overflow-x-auto gap-0 -mb-px">
      <div
        className={tabCls(activeDataset === 'all')}
        onClick={() => setActiveDataset('all')}
      >
        All ({allCount})
      </div>
      {datasets.map(ds => {
        const label = ds.name.replace(/\.csv$/i, '').replace(/_/g, ' ');
        return (
          <div
            key={ds.id}
            className={tabCls(activeDataset === ds.id)}
            onClick={() => setActiveDataset(ds.id)}
          >
            <span>{label} ({ds.students.length})</span>
            <button
              className="text-slate-300 hover:text-red-400 font-bold text-sm transition-colors leading-none"
              onClick={e => handleRemove(e, ds)}
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
