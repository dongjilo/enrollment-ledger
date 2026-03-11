// ── Column map ─────────────────────────────────────────────────────
export const COL = {
  studentNo:    3,
  surname:      7,
  firstName:    8,
  midName:      9,
  suffix:       11,
  gender:       13,
  yearLevel:    15,
  program:      16,
  subjectStart: 18, // first subject code column
  subjectStep:  3,  // each subject block = code, description, units
};

function parseCSVText(text) {
  const rows = [];
  let row = [], field = '', inQuote = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuote) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') inQuote = false;
      else field += c;
    } else {
      if (c === '"') inQuote = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
      else if (c !== '\r') field += c;
    }
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function col(row, idx) {
  return (row[idx] || '').trim();
}

function computeRegularity(students) {
  const byYear = {};
  students.forEach(s => {
    const y = s.year || '__unknown__';
    (byYear[y] = byYear[y] || []).push(s);
  });

  const standards = {};
  for (const [year, group] of Object.entries(byYear)) {
    if (group.length < 2) { standards[year] = null; continue; }
    const freq = {};
    group.forEach(s => s.courses.forEach(c => { freq[c] = (freq[c] || 0) + 1; }));
    const threshold = group.length * 0.5;
    standards[year] = new Set(
      Object.entries(freq).filter(([, n]) => n > threshold).map(([c]) => c)
    );
  }

  return students.map(s => {
    const std = standards[s.year || '__unknown__'];
    if (!std || std.size === 0) return { ...s, regularity: 'unknown', missing: [], extra: [] };
    const sSet = new Set(s.courses);
    const missing = [...std].filter(c => !sSet.has(c));
    const extra   = s.courses.filter(c => !std.has(c));
    return {
      ...s,
      regularity: missing.length === 0 && extra.length === 0 ? 'regular' : 'irregular',
      missing,
      extra,
    };
  });
}

/**
 * @param {string} text Raw CSV text
 * @returns {{ students: object[], subjectNameMap: object } | { error: string }}
 */
export function processCSV(text) {
  const rows = parseCSVText(text);

  let headerIdx = -1;
  for (let i = 0; i < rows.length; i++) {
    if (
      col(rows[i], 0).toLowerCase() === 'count' ||
      col(rows[i], 1).toLowerCase() === 'count'
    ) {
      headerIdx = i;
      break;
    }
  }
  if (headerIdx === -1) {
    return { error: 'Could not find the header row. Make sure this is a CHED enrollment export.' };
  }

  const dataRows = rows.slice(headerIdx + 1).filter(r => {
    const s = col(r, COL.surname);
    return s && s.toLowerCase() !== 'surname';
  });
  if (!dataRows.length) {
    return { error: 'No student records found in this file.' };
  }

  const subjectNameMap = {};

  const students = dataRows.map(row => {
    const courses = [];
    for (let i = COL.subjectStart; i < row.length; i += COL.subjectStep) {
      const code = col(row, i);
      const name = col(row, i + 1);
      if (code && code.toLowerCase() !== 'subject code') {
        courses.push(code);
        if (name && name.toLowerCase() !== 'course description') {
          subjectNameMap[code] = name;
        }
      }
    }
    return {
      studentId: col(row, COL.studentNo),
      fullName:  [
        col(row, COL.surname),
        col(row, COL.firstName),
        col(row, COL.midName),
        col(row, COL.suffix),
      ].filter(Boolean).join(' '),
      gender:  col(row, COL.gender),
      year:    col(row, COL.yearLevel),
      program: col(row, COL.program),
      courses,
    };
  });

  return { students: computeRegularity(students), subjectNameMap };
}
