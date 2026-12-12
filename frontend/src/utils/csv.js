// CSV export helpers: build the file text, download it, and fetch every page of a list.

const MAX_ROWS = 10000; // safety cap so one click can never pull the whole database

// Quote a value when it holds a comma, quote or line break (quotes are doubled).
// Text that starts with = + - @ would run as a formula in Excel, so it gets a leading '.
// Plain numbers and phone numbers like "+91 98765 43210" are left alone.
function cell(value) {
  if (value === null || value === undefined) return '';

  let text = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text) && !/^\+?[\d\s-]+$/.test(text)) {
    text = `'${text}`;
  }

  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(headers, rows) {
  return [headers, ...rows].map((row) => row.map(cell).join(',')).join('\r\n');
}

// "2026-11-07T10:30:00" -> "2026-11-07 10:30"  (sorts correctly in Excel)
export const csvDateTime = (value) => (value ? String(value).replace('T', ' ').slice(0, 16) : '');

// "2026-11-07T10:30:00" -> "2026-11-07"
export const csvDate = (value) => (value ? String(value).slice(0, 10) : '');

// Today as YYYY-MM-DD in the browser's own timezone, for file names
export function todayStamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

// Saves text as a file. The BOM (﻿) makes Excel read names and the ₹ sign correctly.
export function downloadCsv(filename, text) {
  const blob = new Blob(['﻿', text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/*
 * Loads every page of a list. `fetchPage(page)` must return the usual
 * { content, last } response. Stops at the last page or at MAX_ROWS.
 */
export async function fetchAllRows(fetchPage) {
  const rows = [];

  for (let page = 0; ; page += 1) {
    const result = await fetchPage(page);
    rows.push(...result.content);

    if (result.last || result.content.length === 0 || rows.length >= MAX_ROWS) break;
  }

  return rows.slice(0, MAX_ROWS);
}