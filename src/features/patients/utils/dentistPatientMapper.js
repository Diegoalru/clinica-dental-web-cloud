// Qué puede abrir el odontólogo desde "Mis pacientes". Las extensiones .js en los imports permiten probar este
// archivo con `node --test`.
import { attentionActionLabel } from '../../medical-records/utils/attention.js'

/**
 * Botones de un paciente de GET /dentists/me/patients. Puede tener dos: atender la próxima cita (confirmada o en
 * atención) y ver el expediente de la última visita. Lista vacía si no hay nada que abrir todavía.
 *
 * @param {{ lastVisit: object | null, nextAppointment: object | null }} patient
 * @returns {{ appointmentId: number, label: string, status: string }[]}
 */
export function dentistPatientActions({ nextAppointment, lastVisit }) {
  return [nextAppointment, lastVisit]
    .filter((visit) => visit && attentionActionLabel(visit.status))
    .map(({ appointmentId, status }) => ({ appointmentId, status, label: attentionActionLabel(status) }))
}
