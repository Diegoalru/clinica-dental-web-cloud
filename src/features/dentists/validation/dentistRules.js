// Reglas del editor de odontólogos. Repiten las del API: UpdateDentistRequest.cs, SetDentistSchedulesRequest.cs y
// CreateDentistBlockRequest.cs. Si cambian allá, hay que cambiarlas aquí; el API siempre vuelve a validar.
// Las extensiones .js en los imports permiten probar este archivo con `node --test`.
import { parseClinicDate, toApiDateTime } from '../../../utils/clinicTime.js'

const MAX_LICENSE = 30
const MAX_REASON = 255
/** Duración máxima de un bloqueo, en días: un error al escribir el año dejaría al odontólogo sin espacios. */
const MAX_BLOCK_DAYS = 366
const DAY_MS = 86_400_000

const length = (value) => (typeof value === 'string' ? value.trim().length : 0)

/** Errores del perfil: { specialtyId, licenseNumber }, o {} si está bien. */
export function validateProfile(profile) {
  const errors = {}
  if (!profile.specialtyId) errors.specialtyId = 'La especialidad es obligatoria.'
  if (length(profile.licenseNumber) === 0) errors.licenseNumber = 'El número de colegiado es obligatorio.'
  else if (length(profile.licenseNumber) > MAX_LICENSE)
    errors.licenseNumber = `El número de colegiado no puede superar los ${MAX_LICENSE} caracteres.`
  return errors
}

/**
 * Errores del horario por tramo: { [id]: mensaje }, o {} si está bien. Uno que termina a las 12:00 no choca con
 * otro que empieza a las 12:00. En un traslape, el mensaje queda en el que empieza después.
 */
export function validateSchedules(schedules) {
  const errors = {}
  const complete = []
  for (const period of schedules) {
    if (!period.startTime || !period.endTime) errors[period.id] = 'Complete las dos horas.'
    else if (period.endTime <= period.startTime) errors[period.id] = 'La hora de fin debe ser mayor que la de inicio.'
    else complete.push(period)
  }

  // "HH:mm" se ordena bien como texto. Se compara con el fin más tardío del día, no solo con el tramo anterior
  complete.sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime))
  const latestEnd = {}
  for (const { id, dayOfWeek, startTime, endTime } of complete) {
    const previousEnd = latestEnd[dayOfWeek] ?? ''
    if (startTime < previousEnd) errors[id] = 'Se traslapa con otro tramo del día.'
    if (endTime > previousEnd) latestEnd[dayOfWeek] = endTime
  }
  return errors
}

// <input type="date"> acepta años de hasta 6 dígitos
const hasFourDigitYear = (date) => /^\d{4}-/.test(date)
const INVALID_YEAR = 'Revise el año.'

// El orden y la duración se revisan en la fecha de fin; `deps` la vuelve a revisar cuando cambia cualquiera de las otras
const deps = ['endDate']

/** Reglas del formulario de bloqueo (React Hook Form). */
export const blockRules = {
  startDate: {
    required: 'Indique la fecha de inicio.',
    validate: (value) => hasFourDigitYear(value) || INVALID_YEAR,
    deps,
  },
  startTime: { required: 'Indique la hora de inicio.', deps },
  endDate: {
    required: 'Indique la fecha de fin.',
    validate: (value, form) => {
      if (!hasFourDigitYear(value)) return INVALID_YEAR
      if (!hasFourDigitYear(form.startDate) || !form.startTime || !form.endTime) return true
      const start = parseClinicDate(toApiDateTime(form.startDate, form.startTime))
      const end = parseClinicDate(toApiDateTime(value, form.endTime))
      if (end <= start) return 'El fin debe ser posterior al inicio.'
      if (end <= new Date()) return 'El bloqueo ya terminó. Elija un fin futuro.'
      return end - start <= MAX_BLOCK_DAYS * DAY_MS || `El bloqueo no puede durar más de ${MAX_BLOCK_DAYS} días.`
    },
  },
  endTime: { required: 'Indique la hora de fin.', deps },
  reason: {
    validate: (value) => length(value) <= MAX_REASON || `El motivo no puede superar los ${MAX_REASON} caracteres.`,
  },
}
