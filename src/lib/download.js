const cell = (v) => {
  const s = v === undefined || v === null ? '' : String(v)
  // Quote and neutralise spreadsheet formulas.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/** Builds CSV text from a header row and data rows. */
export const toCsv = (header, rows) => [header, ...rows].map((r) => r.map(cell).join(',')).join('\n')

/** Saves text as a file through a temporary link. */
export function downloadText(filename, text, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
