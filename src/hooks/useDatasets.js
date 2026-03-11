import { create } from 'zustand';
import { processCSV } from '../utils/csvParser.js';

export const useDatasetsStore = create((set, get) => ({
  datasets: [],          // [{ id, name, students }]
  activeDataset: 'all',  // 'all' | dataset.id
  subjectNames: {},      // { code: description } merged across all CSVs

  setActiveDataset(id) {
    set({ activeDataset: id });
  },

  async loadFiles(fileList) {
    const files = Array.from(fileList);
    const errors = [];

    for (const file of files) {
      if (!file.name.endsWith('.csv')) {
        errors.push(`${file.name} is not a CSV file.`);
        continue;
      }

      // Check for duplicate
      const existing = get().datasets.find(d => d.name === file.name);
      if (existing) {
        if (!window.confirm(`"${file.name}" is already loaded. Replace it?`)) continue;
        set(s => ({ datasets: s.datasets.filter(d => d.name !== file.name) }));
      }

      const text = await readFile(file);
      const result = processCSV(text);

      if (result.error) {
        errors.push(result.error);
        continue;
      }

      set(s => ({
        datasets: [
          ...s.datasets,
          { id: crypto.randomUUID(), name: file.name, students: result.students },
        ],
        subjectNames: { ...s.subjectNames, ...result.subjectNameMap },
      }));
    }

    return errors;
  },

  removeDataset(id) {
    const datasets = get().datasets.filter(d => d.id !== id);
    set({
      datasets,
      activeDataset: get().activeDataset === id ? 'all' : get().activeDataset,
    });
  },

  /** Returns students for the current active tab (with _dsName/_dsId injected) */
  getViewStudents() {
    const { datasets, activeDataset } = get();
    if (activeDataset === 'all') {
      return datasets.flatMap(d =>
        d.students.map(s => ({ ...s, _dsName: d.name, _dsId: d.id }))
      );
    }
    const ds = datasets.find(d => d.id === activeDataset);
    return ds ? ds.students.map(s => ({ ...s, _dsName: ds.name, _dsId: ds.id })) : [];
  },
}));

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => resolve(e.target.result);
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
    reader.readAsText(file);
  });
}
