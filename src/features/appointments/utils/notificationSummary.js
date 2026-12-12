// Resume una notificación del detalle de la cita (GET /appointments/:id) para la tarjeta «Notificaciones».
// Las extensiones .js en los imports permiten probar este archivo con `node --test`.
import {
  NOTIFICATION_ERROR_LABELS,
  NOTIFICATION_STATUS,
  NOTIFICATION_TYPE,
  NOTIFICATION_TYPE_LABELS,
  describeStatus,
} from '../../../constants/appointmentStatus.js'
import { parseClinicDate } from '../../../utils/clinicTime.js'
import { formatDateTimeLog, formatDateTimeShort } from '../../../utils/dateLabels.js'

/** Motivo legible de un código de last_error. */
export function notificationErrorLabel(code) {
  if (!code) return null
  return NOTIFICATION_ERROR_LABELS[code] ?? `Error desconocido (${code})`
}

function describeState(notification, now) {
  const { status, lastError, retryCount, scheduledFor, sentAt, lastAttemptAt } = notification
  switch (status) {
    case NOTIFICATION_STATUS.SENT:
      return { label: 'Enviada', tone: 'emerald', detail: sentAt ? `Enviada el ${formatDateTimeLog(sentAt)}` : '' }

    case NOTIFICATION_STATUS.PENDING:
      // Un fallo transitorio deja la fila en PENDING con el motivo y la hora del próximo intento
      if (lastError) {
        return {
          label: 'Reintentando',
          tone: 'amber',
          detail: `Intento ${retryCount} sin éxito: ${notificationErrorLabel(lastError)}. `
            + `Próximo intento: ${formatDateTimeLog(scheduledFor)}`,
        }
      }
      if (parseClinicDate(scheduledFor) > now) {
        return { label: 'Programada', tone: 'sky', detail: `Se enviará el ${formatDateTimeLog(scheduledFor)}` }
      }
      return { label: 'En cola', tone: 'amber', detail: `En espera de envío desde el ${formatDateTimeLog(scheduledFor)}` }

    case NOTIFICATION_STATUS.FAILED: {
      const reason = notificationErrorLabel(lastError) ?? 'No se pudo enviar'
      return {
        label: 'Fallida',
        tone: 'rose',
        detail: lastAttemptAt ? `${reason} · ${formatDateTimeLog(lastAttemptAt)}` : reason,
      }
    }

    case NOTIFICATION_STATUS.CANCELLED:
      return { label: 'Cancelada', tone: 'slate', detail: 'No se envió porque la cita cambió.' }

    default:
      return { ...describeStatus(status), detail: '' }
  }
}

/**
 * Título, insignia (texto y tono de StatusBadge), línea de detalle y, en una reprogramación, el horario anterior.
 *
 * @param {{ type: string, status: string, recipient?: string, retryCount?: number, scheduledFor: string,
 *   sentAt?: string | null, lastAttemptAt?: string | null, lastError?: string | null,
 *   previousStartsAt?: string | null }} notification
 * @param {Date} [now]
 */
export function describeNotification(notification, now = new Date()) {
  // La confirmación de una reprogramación lleva el horario anterior (previous_starts_at)
  const isReschedule = notification.type === NOTIFICATION_TYPE.CONFIRMATION && Boolean(notification.previousStartsAt)
  return {
    title: isReschedule ? 'Reprogramación' : NOTIFICATION_TYPE_LABELS[notification.type] ?? notification.type,
    previous: isReschedule ? `Horario anterior: ${formatDateTimeShort(notification.previousStartsAt)}` : null,
    ...describeState(notification, now),
  }
}
