// Formatos de presentación compartidos.

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/** «2026-12-09» → «9 dic 2026». Si no es una fecha válida, devuelve el texto tal cual. */
export function formatShortDate(value) {
 const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ''))
 if (!match) return value ?? '—'
 const [, year, month, day] = match
 return `${Number(day)} ${MESES[Number(month) - 1] ?? month} ${year}`
}

/** Puntaje 0-10 con un decimal y coma decimal. */
export const formatScore = (value) =>
 typeof value === 'number' && Number.isFinite(value)
  ? (Math.round(value * 10 + 1e-9) / 10).toFixed(1).replace('.', ',')
  : '—'
