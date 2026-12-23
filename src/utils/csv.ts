type Cell = string | number | null | undefined;

const PHONE = /^\+?[\d\s()-]+$/;

const toCell = (value: Cell) => {
  let text = value == null ? '' : String(value);
  // A spreadsheet runs text starting with these as a formula, and masjids write some of it.
  if (/^[=+\-@\t\r]/.test(text) && !PHONE.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** Saves rows as a CSV file. The byte order mark makes Excel read it as UTF-8. */
export function downloadCsv(fileName: string, header: string[], rows: Cell[][]) {
  const csv = [header, ...rows].map(row => row.map(toCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
