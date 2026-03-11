const CORS_PROXY = 'https://corsproxy.io/?url=';

export function notionUrl(url) {
  return `${CORS_PROXY}${encodeURIComponent(url)}`;
}

export const NOTION_VERSION = '2022-06-28';

export const FLAG_CATEGORIES = [
  'To Confirm Sections',
  'Subject Not Found',
  'Time Conflict',
  'Clarify Section/Block',
  'Prospectus Clarification',
  'Other',
];

export const PROGRAM_OPTIONS = [
  'BA COMM',
  'AB',
  'BSP',
  'AB ENGLISH',
  'BAPS',
];

export const NOTION_STORAGE_KEY = 'enrollmentLedger_notion';

export function loadNotionConfig() {
  try {
    return JSON.parse(localStorage.getItem(NOTION_STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

export function saveNotionConfig(cfg) {
  try {
    localStorage.setItem(NOTION_STORAGE_KEY, JSON.stringify(cfg));
  } catch {}
}

/**
 * Query Notion DB for existing entries, paginated.
 * Returns a map of { [studentName]: pageId }
 */
export async function queryExistingEntries(cfg) {
  const existing = {};
  let cursor = undefined;

  do {
    const body = { page_size: 100 };
    if (cursor) body.start_cursor = cursor;

    const res = await fetch(notionUrl(`https://api.notion.com/v1/databases/${cfg.dbId}/query`), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
        'Notion-Version': NOTION_VERSION,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Notion query failed: ${res.status}`);
    }

    const data = await res.json();
    (data.results || []).forEach(page => {
      const title = page.properties?.['Student Name']?.title?.[0]?.plain_text;
      if (title) existing[title] = page.id;
    });

    cursor = data.has_more ? data.next_cursor : undefined;
  } while (cursor);

  return existing;
}

/**
 * Send one student to Notion (POST new or PATCH existing).
 */
export async function sendStudentToNotion({
  cfg,
  student,
  existingPageId,
  isOverwrite,
  flagReason,
  flagCategories,
  batch,
  yearNorm,
}) {
  const properties = {
    'Student Name': { title: [{ text: { content: student.fullName || '' } }] },
    'Batch':        { select: { name: batch } },
    'Year Level':   { select: { name: yearNorm } },
    'Program':      { select: { name: student.program } },
    'Flag Reason':  { rich_text: [{ text: { content: flagReason } }] },
    'Status':       { select: { name: 'Pending' } },
    ...(flagCategories.length
      ? { 'Flag Category': { multi_select: flagCategories.map(name => ({ name })) } }
      : {}),
  };

  const url    = isOverwrite && existingPageId
    ? notionUrl(`https://api.notion.com/v1/pages/${existingPageId}`)
    : notionUrl('https://api.notion.com/v1/pages');
  const method = isOverwrite && existingPageId ? 'PATCH' : 'POST';
  const body   = isOverwrite && existingPageId
    ? { properties }
    : { parent: { database_id: cfg.dbId }, properties };

  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json',
      'Notion-Version': NOTION_VERSION,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || String(res.status));
  }
}
