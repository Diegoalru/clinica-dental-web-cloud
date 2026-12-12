import assert from 'node:assert/strict'
import test from 'node:test'
import { NOTIFICATION_ERROR_LABELS } from '../../../constants/appointmentStatus.js'
import { describeNotification, notificationErrorLabel } from './notificationSummary.js'

const now = new Date('2026-12-10T10:00:00-06:00')

const notification = (changes) => ({
  id: 1,
  type: 'CONFIRMATION',
  channel: 'EMAIL',
  recipient: 'ana@correo.cr',
  status: 'PENDING',
  retryCount: 0,
  scheduledFor: '2026-12-10T09:00:00-06:00',
  sentAt: null,
  lastAttemptAt: null,
  lastError: null,
  previousStartsAt: null,
  ...changes,
})

test('una notificación enviada muestra la hora de envío en Costa Rica', () => {
  const summary = describeNotification(notification({
    status: 'SENT',
    sentAt: '2026-12-10T09:15:30.123-06:00',
    lastAttemptAt: '2026-12-10T09:15:30.123-06:00',
  }), now)
  assert.deepEqual(summary, {
    title: 'Confirmación',
    previous: null,
    label: 'Enviada',
    tone: 'emerald',
    detail: 'Enviada el 10 dic 2026 · 09:15',
  })
})

test('una hora en UTC después de medianoche sigue siendo el día anterior en Costa Rica', () => {
  const summary = describeNotification(notification({ status: 'SENT', sentAt: '2026-12-11T03:00:00Z' }), now)
  assert.equal(summary.detail, 'Enviada el 10 dic 2026 · 21:00')
})

test('un recordatorio futuro está programado', () => {
  const summary = describeNotification(notification({
    type: 'REMINDER',
    scheduledFor: '2026-12-14T09:30:00-06:00',
  }), now)
  assert.equal(summary.title, 'Recordatorio')
  assert.equal(summary.label, 'Programada')
  assert.equal(summary.tone, 'sky')
  assert.equal(summary.detail, 'Se enviará el 14 dic 2026 · 09:30')
})

test('una notificación vencida sin intentos está en cola', () => {
  const summary = describeNotification(notification({ scheduledFor: '2026-12-10T09:59:00-06:00' }), now)
  assert.equal(summary.label, 'En cola')
  assert.equal(summary.tone, 'amber')
  assert.equal(summary.detail, 'En espera de envío desde el 10 dic 2026 · 09:59')
})

test('vence justo ahora: ya está en cola', () => {
  const summary = describeNotification(notification({ scheduledFor: '2026-12-10T16:00:00Z' }), now)
  assert.equal(summary.label, 'En cola')
})

test('un fallo transitorio queda pendiente con el motivo y el próximo intento', () => {
  const summary = describeNotification(notification({
    retryCount: 2,
    lastError: 'SMTP_ERROR',
    lastAttemptAt: '2026-12-10T09:55:00-06:00',
    scheduledFor: '2026-12-10T10:10:00-06:00',
  }), now)
  assert.equal(summary.label, 'Reintentando')
  assert.equal(summary.tone, 'amber')
  assert.equal(summary.detail, 'Intento 2 sin éxito: Error del servidor de correo. Próximo intento: 10 dic 2026 · 10:10')
})

test('una fallida muestra el motivo y la hora del último intento', () => {
  const summary = describeNotification(notification({
    status: 'FAILED',
    lastError: 'RESERVED_DOMAIN',
    lastAttemptAt: '2026-12-10T09:00:05-06:00',
  }), now)
  assert.equal(summary.label, 'Fallida')
  assert.equal(summary.tone, 'rose')
  assert.equal(summary.detail, 'Correo de ejemplo: no se envía · 10 dic 2026 · 09:00')
})

test('una fallida anterior a los intentos registrados no tiene motivo', () => {
  const summary = describeNotification(notification({ status: 'FAILED' }), now)
  assert.equal(summary.detail, 'No se pudo enviar')
})

test('un código de error desconocido se muestra tal cual', () => {
  assert.equal(notificationErrorLabel('QUOTA'), 'Error desconocido (QUOTA)')
  assert.equal(notificationErrorLabel(null), null)
  const summary = describeNotification(notification({ status: 'FAILED', lastError: 'QUOTA' }), now)
  assert.equal(summary.detail, 'Error desconocido (QUOTA)')
})

test('hay una etiqueta para cada código del CHECK de notifications.last_error', () => {
  assert.deepEqual(Object.keys(NOTIFICATION_ERROR_LABELS).sort(), [
    'INVALID_RECIPIENT', 'MESSAGE_REJECTED', 'NO_RECIPIENT', 'RECIPIENT_REJECTED', 'RESERVED_DOMAIN',
    'SMTP_ERROR', 'TIMEOUT',
  ])
})

test('una cancelada explica que la cita cambió', () => {
  const summary = describeNotification(notification({ type: 'REMINDER', status: 'CANCELLED' }), now)
  assert.equal(summary.label, 'Cancelada')
  assert.equal(summary.tone, 'slate')
  assert.equal(summary.detail, 'No se envió porque la cita cambió.')
})

test('la confirmación de una reprogramación muestra el horario anterior', () => {
  const summary = describeNotification(notification({ previousStartsAt: '2026-12-11T08:00:00-06:00' }), now)
  assert.equal(summary.title, 'Reprogramación')
  assert.equal(summary.previous, 'Horario anterior: Vie 11 dic · 08:00')
})

test('la cancelación y el recordatorio no son reprogramaciones', () => {
  const summary = describeNotification(notification({ type: 'CANCELLATION' }), now)
  assert.equal(summary.title, 'Cancelación')
  assert.equal(summary.previous, null)
})

test('un estado o tipo desconocido se muestra tal cual, en gris', () => {
  const summary = describeNotification(notification({ type: 'SMS', status: 'QUEUED' }), now)
  assert.equal(summary.title, 'SMS')
  assert.equal(summary.label, 'QUEUED')
  assert.equal(summary.tone, 'slate')
  assert.equal(summary.detail, '')
})
