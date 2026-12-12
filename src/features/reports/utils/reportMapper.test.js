import assert from 'node:assert/strict'
import test from 'node:test'
import {
  REPORT_STATUS_OPTIONS,
  defaultReportFilters,
  describePreviousPeriod,
  formatDelta,
  formatRange,
  percent,
  periodDays,
  toFilterOption,
  toReportParams,
  toReportView,
  validateReportFilters,
} from './reportMapper.js'

const counts = (values = {}) => ({
  total: 0,
  pending: 0,
  confirmed: 0,
  inProgress: 0,
  completed: 0,
  cancelled: 0,
  noShow: 0,
  ...values,
})

// Respuesta del API para octubre de 2026 (jueves 1 a sábado 31), agrupada por semana
const response = {
  from: '2026-10-01',
  to: '2026-10-31',
  previousFrom: '2026-08-31',
  previousTo: '2026-09-30',
  previousTotal: 16,
  granularity: 'WEEK',
  totals: counts({ total: 20, pending: 5, confirmed: 4, inProgress: 1, completed: 6, cancelled: 2, noShow: 2 }),
  series: [
    { from: '2026-10-01', to: '2026-10-04', counts: counts({ total: 3, completed: 2, pending: 1 }) },
    { from: '2026-10-05', to: '2026-10-11', counts: counts({ total: 17, completed: 4, cancelled: 2, noShow: 2, pending: 4, confirmed: 4, inProgress: 1 }) },
  ],
  byDentist: [
    { dentistId: 1, name: 'Dra. Ana Mora', counts: counts({ total: 9, completed: 3, noShow: 1, pending: 3, confirmed: 2 }) },
  ],
  byService: [{ serviceId: 2, name: 'Valoración inicial', counts: counts({ total: 6, completed: 1, pending: 5 }) }],
}

test('suma pendientes, confirmadas y en atención como "por atender"', () => {
  const report = toReportView(response)
  assert.equal(report.total, 20)
  assert.equal(report.open, 10)
  assert.equal(report.completed + report.cancelled + report.noShow + report.open, report.total)
  assert.equal(report.byDentist[0].open, 5)
  assert.deepEqual(report.byService[0], { serviceId: 2, name: 'Valoración inicial', count: 6 })
})

test('etiqueta las semanas con su primer día y el tooltip con el rango', () => {
  const report = toReportView(response)
  assert.deepEqual(
    report.series.map(({ key, label, rangeLabel }) => ({ key, label, rangeLabel })),
    [
      { key: '2026-10-01', label: '1 oct', rangeLabel: '1 oct – 4 oct' },
      { key: '2026-10-05', label: '5 oct', rangeLabel: '5 oct – 11 oct' },
    ],
  )
})

test('etiqueta los meses y agrega el año si el período cruza de año', () => {
  const monthly = {
    ...response,
    granularity: 'MONTH',
    series: [
      { from: '2026-11-15', to: '2026-11-30', counts: counts() },
      { from: '2026-12-01', to: '2026-12-31', counts: counts() },
    ],
  }
  assert.deepEqual(toReportView(monthly).series.map((bucket) => bucket.label), ['nov', 'dic'])

  const crossing = {
    ...monthly,
    series: [...monthly.series, { from: '2027-01-01', to: '2027-01-10', counts: counts() }],
  }
  assert.deepEqual(toReportView(crossing).series.map((bucket) => bucket.label), ['nov 2026', 'dic 2026', 'ene 2027'])
})

test('compara contra el período anterior y avisa si no tuvo citas', () => {
  const report = toReportView(response)
  assert.equal(report.previousDeltaPercent, 25)
  assert.equal(describePreviousPeriod(report), '+25 % vs. 31 ago – 30 sep')

  const withoutPrevious = toReportView({ ...response, previousTotal: 0 })
  assert.equal(withoutPrevious.previousDeltaPercent, null)
  assert.equal(describePreviousPeriod(withoutPrevious), 'Sin citas del 31 ago – 30 sep')
})

test('formatea la variación y los porcentajes', () => {
  assert.equal(formatDelta(6), '+6 %')
  assert.equal(formatDelta(-3), '−3 %')
  assert.equal(formatDelta(0), '0 %')
  assert.equal(formatDelta(null), null)
  assert.equal(percent(6, 20), '30 %')
  assert.equal(percent(1, 0), '0 %')
})

test('muestra el año cuando el rango cruza de año', () => {
  assert.equal(formatRange('2026-12-28', '2027-01-03'), '28 dic 2026 – 3 ene 2027')
  assert.equal(formatRange('2026-10-04', '2026-10-04'), '4 oct')
})

test('abre con el mes en curso completo', () => {
  assert.deepEqual(defaultReportFilters('2026-12-09'), {
    from: '2026-12-01',
    to: '2026-12-31',
    dentistId: '',
    serviceId: '',
    status: '',
  })
  assert.equal(defaultReportFilters('2028-02-10').to, '2028-02-29')
})

test('valida el período con las mismas reglas que el API', () => {
  assert.deepEqual(validateReportFilters({ from: '2026-10-01', to: '2026-10-31' }), {})
  assert.deepEqual(validateReportFilters({ from: '2026-10-31', to: '2026-10-01' }), {
    to: 'La fecha final no puede ser anterior a la inicial.',
  })
  assert.equal(periodDays('2026-01-01', '2026-12-31'), 365)
  assert.deepEqual(validateReportFilters({ from: '2026-01-01', to: '2027-01-01' }), {})
  assert.deepEqual(validateReportFilters({ from: '2026-01-01', to: '2027-01-02' }), {
    to: 'El período no puede ser mayor a 366 días.',
  })
  assert.deepEqual(validateReportFilters({ from: '', to: '2026-10-01' }), {
    from: 'La fecha inicial es obligatoria.',
  })
})

test('solo acepta años de 2000 a 2100, con el mensaje en cada fecha', () => {
  const year = 'El año debe estar entre 2000 y 2100.'
  assert.deepEqual(validateReportFilters({ from: '2000-01-01', to: '2000-01-31' }), {})
  assert.deepEqual(validateReportFilters({ from: '2100-12-01', to: '2100-12-31' }), {})
  assert.deepEqual(validateReportFilters({ from: '0001-01-01', to: '2026-01-31' }), { from: year })
  assert.deepEqual(validateReportFilters({ from: '2026-12-01', to: '9999-12-31' }), { to: year })
  assert.deepEqual(validateReportFilters({ from: '1999-12-31', to: '20260-12-31' }), { from: year, to: year })
  assert.deepEqual(validateReportFilters({ from: '1999-12-31', to: '' }), {
    from: year,
    to: 'La fecha final es obligatoria.',
  })
})

test('no envía los filtros vacíos', () => {
  assert.deepEqual(toReportParams({ from: '2026-10-01', to: '2026-10-31', dentistId: '', serviceId: '3', status: '' }), {
    from: '2026-10-01',
    to: '2026-10-31',
    dentistId: undefined,
    serviceId: '3',
    status: undefined,
  })
})

test('marca los odontólogos y servicios inactivos en los filtros', () => {
  assert.deepEqual(toFilterOption({ id: 4, name: 'Dr. Luis Rojas', status: 'INACTIVE' }), {
    value: '4',
    label: 'Dr. Luis Rojas (inactivo)',
  })
  assert.deepEqual(toFilterOption({ id: 1, name: 'Limpieza dental', status: 'ACTIVE' }), {
    value: '1',
    label: 'Limpieza dental',
  })
})

test('el filtro de estado ofrece los seis estados, también "en atención"', () => {
  assert.deepEqual(
    REPORT_STATUS_OPTIONS.map((option) => option.value),
    ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW'],
  )
  assert.equal(REPORT_STATUS_OPTIONS.find((option) => option.value === 'IN_PROGRESS').label, 'En atención')
})
