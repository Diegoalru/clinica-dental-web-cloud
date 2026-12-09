// Adapta el reporte de citas del API (GET /reports/appointments) para la página de reportes.
// Las extensiones .js en los imports permiten probar este archivo con `node --test`.
import { APPOINTMENT_STATUS, APPOINTMENT_STATUS_LABELS } from '../../../constants/appointmentStatus.js'

/** Mayor período que acepta el API, en días. */
export const MAX_PERIOD_DAYS = 366

// Años que acepta el API
const MIN_YEAR = 2000
const MAX_YEAR = 2100

/** Cómo agrupa el API la serie del gráfico: por semana (hasta 92 días) o por mes. */
export const REPORT_GRANULARITY = Object.freeze({ WEEK: 'WEEK', MONTH: 'MONTH' })

// Igual que MONTH_SHORT de utils/dateLabels.js, que no se puede cargar con `node --test` (importa sin extensión)
const MONTH_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

const DAY_MS = 86_400_000

// IN_PROGRESS existe en el API y en la base, pero todavía no en constants/appointmentStatus.js
const IN_PROGRESS = 'IN_PROGRESS'
const LOCAL_STATUS_LABELS = { [IN_PROGRESS]: 'En atención' }

/** Opciones del filtro de estado, en el orden del ciclo de la cita. */
export const REPORT_STATUS_OPTIONS = Object.freeze(
  [
    APPOINTMENT_STATUS.PENDING,
    APPOINTMENT_STATUS.CONFIRMED,
    IN_PROGRESS,
    APPOINTMENT_STATUS.COMPLETED,
    APPOINTMENT_STATUS.CANCELLED,
    APPOINTMENT_STATUS.NO_SHOW,
  ].map((value) => ({ value, label: APPOINTMENT_STATUS_LABELS[value] ?? LOCAL_STATUS_LABELS[value] })),
)

const pad = (value) => String(value).padStart(2, '0')

function splitIso(iso) {
  const [year, month, day] = iso.split('-').map(Number)
  return { year, month, day }
}

// Días desde 1970 de una fecha "AAAA-MM-DD", sin pasar por la zona del navegador
function dayNumber(iso) {
  const { year, month, day } = splitIso(iso)
  return Date.UTC(year, month - 1, day) / DAY_MS
}

/** Días del período, contando los dos extremos ("2026-10-01" a "2026-10-31" = 31). */
export function periodDays(from, to) {
  return dayNumber(to) - dayNumber(from) + 1
}

/**
 * Filtros con los que abre la página: el mes en curso completo, para ver también lo que falta por atender.
 *
 * @param {string} today "AAAA-MM-DD" en Costa Rica (todayInClinic())
 */
export function defaultReportFilters(today) {
  const { year, month } = splitIso(today)
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return {
    from: `${year}-${pad(month)}-01`,
    to: `${year}-${pad(month)}-${pad(lastDay)}`,
    dentistId: '',
    serviceId: '',
    status: '',
  }
}

function dateError(iso, requiredMessage) {
  if (!iso) return requiredMessage
  // <input type="date"> acepta años de hasta 6 dígitos
  const { year } = splitIso(iso)
  return year >= MIN_YEAR && year <= MAX_YEAR ? null : `El año debe estar entre ${MIN_YEAR} y ${MAX_YEAR}.`
}

/**
 * Las mismas reglas que el API, para no pedir un reporte que va a rechazar.
 *
 * @returns {Record<string, string>} mensaje por campo; vacío si los filtros son válidos
 */
export function validateReportFilters({ from, to }) {
  const errors = {}
  const fromError = dateError(from, 'La fecha inicial es obligatoria.')
  const toError = dateError(to, 'La fecha final es obligatoria.')
  if (fromError) errors.from = fromError
  if (toError) errors.to = toError
  if (fromError || toError) return errors

  const days = periodDays(from, to)
  if (days < 1) errors.to = 'La fecha final no puede ser anterior a la inicial.'
  else if (days > MAX_PERIOD_DAYS) errors.to = `El período no puede ser mayor a ${MAX_PERIOD_DAYS} días.`
  return errors
}

/** Parámetros del request. Los filtros vacíos ("Todos") no se envían. */
export function toReportParams({ from, to, dentistId, serviceId, status }) {
  return {
    from,
    to,
    dentistId: dentistId || undefined,
    serviceId: serviceId || undefined,
    status: status || undefined,
  }
}

/** Opción de un select de filtro a partir de { id, name, status } del API. */
export function toFilterOption({ id, name, status }) {
  return { value: String(id), label: status === 'INACTIVE' ? `${name} (inactivo)` : name }
}

/** "5 oct" */
export function formatDayMonth(iso) {
  const { month, day } = splitIso(iso)
  return `${day} ${MONTH_SHORT[month - 1]}`
}

/** "5 oct 2026" */
export function formatDayMonthYear(iso) {
  return `${formatDayMonth(iso)} ${splitIso(iso).year}`
}

/** "5 oct – 11 oct"; con el año si el rango cruza de año ("28 dic 2026 – 3 ene 2027"). */
export function formatRange(from, to) {
  if (from === to) return formatDayMonth(from)
  return splitIso(from).year === splitIso(to).year
    ? `${formatDayMonth(from)} – ${formatDayMonth(to)}`
    : `${formatDayMonthYear(from)} – ${formatDayMonthYear(to)}`
}

/** "76 %" del total. */
export function percent(part, total) {
  return total === 0 ? '0 %' : `${Math.round((part / total) * 100)} %`
}

/** Variación porcentual contra el período anterior; null si el anterior no tuvo citas. */
export function deltaPercent(current, previous) {
  return previous === 0 ? null : Math.round(((current - previous) / previous) * 100)
}

/** "+6 %", "−3 %", "0 %" o null. */
export function formatDelta(value) {
  if (value === null || value === undefined) return null
  if (value > 0) return `+${value} %`
  if (value < 0) return `−${Math.abs(value)} %`
  return '0 %'
}

/** Nota del indicador de total: la variación contra el período anterior y qué días son. */
export function describePreviousPeriod(report) {
  const range = formatRange(report.previousPeriod.from, report.previousPeriod.to)
  const delta = formatDelta(report.previousDeltaPercent)
  return delta === null ? `Sin citas del ${range}` : `${delta} vs. ${range}`
}

// Atendidas, canceladas, no asistidas y "por atender" (pendientes, confirmadas o en atención)
function toCounts(counts) {
  return {
    total: counts.total,
    completed: counts.completed,
    cancelled: counts.cancelled,
    noShow: counts.noShow,
    open: counts.pending + counts.confirmed + counts.inProgress,
  }
}

/**
 * Adapta la respuesta del API para la página: totales, serie del gráfico con etiquetas y desgloses.
 * Total = atendidas + canceladas + no asistidas + por atender.
 */
export function toReportView(response) {
  const totals = toCounts(response.totals)
  const isWeekly = response.granularity === REPORT_GRANULARITY.WEEK
  const years = new Set(response.series.map((bucket) => splitIso(bucket.from).year))

  const bucketLabel = (bucket) => {
    if (isWeekly) return formatDayMonth(bucket.from)
    const { year, month } = splitIso(bucket.from)
    return years.size > 1 ? `${MONTH_SHORT[month - 1]} ${year}` : MONTH_SHORT[month - 1]
  }

  return {
    period: { from: response.from, to: response.to },
    previousPeriod: { from: response.previousFrom, to: response.previousTo },
    granularity: response.granularity,
    ...totals,
    previousTotal: response.previousTotal,
    previousDeltaPercent: deltaPercent(totals.total, response.previousTotal),
    series: response.series.map((bucket) => ({
      key: bucket.from,
      label: bucketLabel(bucket),
      rangeLabel: formatRange(bucket.from, bucket.to),
      ...toCounts(bucket.counts),
    })),
    byDentist: response.byDentist.map((row) => ({
      dentistId: row.dentistId,
      name: row.name,
      ...toCounts(row.counts),
    })),
    byService: response.byService.map((row) => ({
      serviceId: row.serviceId,
      name: row.name,
      count: row.counts.total,
    })),
  }
}
