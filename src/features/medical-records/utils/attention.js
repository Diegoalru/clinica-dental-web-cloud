// Qué puede hacer el odontólogo con una cita según su estado. Repite las reglas del API (AppointmentStatusRules),
// que es quien decide. Las extensiones .js en los imports permiten probar este archivo con `node --test`.
import { APPOINTMENT_STATUS } from '../../../constants/appointmentStatus.js'
import { hasStarted } from '../../appointments/utils/appointmentMapper.js'

const AGENDA_ACTIONS = Object.freeze({
  [APPOINTMENT_STATUS.CONFIRMED]: 'Atender',
  [APPOINTMENT_STATUS.IN_PROGRESS]: 'Continuar atención',
  [APPOINTMENT_STATUS.COMPLETED]: 'Ver expediente',
})

/** Texto del botón de la agenda que abre la atención, o null si la cita no se puede abrir desde ahí. */
export function attentionActionLabel(status) {
  return AGENDA_ACTIONS[status] ?? null
}

/**
 * Acciones de la pantalla de atención. Una cita se atiende si está confirmada; "No asistió" aplica a una cita
 * pendiente o confirmada cuya hora ya llegó; el expediente se llena solo con la cita en atención.
 *
 * @param {{ status: string, startsAt: string }} appointment
 * @param {Date} [now]
 */
export function attentionPermissions(appointment, now = new Date()) {
  const { status } = appointment
  const isOpen = status === APPOINTMENT_STATUS.PENDING || status === APPOINTMENT_STATUS.CONFIRMED
  return {
    canStart: status === APPOINTMENT_STATUS.CONFIRMED,
    canMarkNoShow: isOpen && hasStarted(appointment, now),
    canEditRecord: status === APPOINTMENT_STATUS.IN_PROGRESS,
  }
}

/**
 * Separa los expedientes del paciente (GET /patients/:id/medical-records) en el de esta cita y los antecedentes.
 */
export function splitRecords(records, appointmentId) {
  return {
    current: records.find((record) => record.appointmentId === appointmentId) ?? null,
    previous: records.filter((record) => record.appointmentId !== appointmentId),
  }
}
