import assert from 'node:assert/strict'
import test from 'node:test'
import { attentionActionLabel, attentionPermissions, splitRecords } from './attention.js'

const ALL_STATUSES = ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW']
const startsAt = '2026-11-20T09:00:00-06:00'
const before = new Date('2026-11-20T14:59:00Z')
const after = new Date('2026-11-20T15:00:00Z')

test('la agenda abre la atención de citas confirmadas, en atención y completadas', () => {
  assert.equal(attentionActionLabel('CONFIRMED'), 'Atender')
  assert.equal(attentionActionLabel('IN_PROGRESS'), 'Continuar atención')
  assert.equal(attentionActionLabel('COMPLETED'), 'Ver expediente')
  for (const status of ['PENDING', 'CANCELLED', 'NO_SHOW']) assert.equal(attentionActionLabel(status), null)
})

test('solo una cita confirmada puede pasar a atención', () => {
  for (const status of ALL_STATUSES) {
    assert.equal(attentionPermissions({ status, startsAt }, after).canStart, status === 'CONFIRMED', status)
  }
})

test('el expediente solo se llena con la cita en atención', () => {
  for (const status of ALL_STATUSES) {
    assert.equal(attentionPermissions({ status, startsAt }, after).canEditRecord, status === 'IN_PROGRESS', status)
  }
})

test('"No asistió" aplica desde la hora de la cita y solo si sigue abierta', () => {
  for (const status of ['PENDING', 'CONFIRMED']) {
    assert.equal(attentionPermissions({ status, startsAt }, before).canMarkNoShow, false)
    assert.equal(attentionPermissions({ status, startsAt }, after).canMarkNoShow, true)
  }
  for (const status of ['IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW']) {
    assert.equal(attentionPermissions({ status, startsAt }, after).canMarkNoShow, false)
  }
})

test('separa el expediente de la cita de los antecedentes y conserva el orden', () => {
  const records = [{ id: 3, appointmentId: 30 }, { id: 2, appointmentId: 20 }, { id: 1, appointmentId: 10 }]
  assert.deepEqual(splitRecords(records, 20), { current: records[1], previous: [records[0], records[2]] })
  assert.deepEqual(splitRecords(records, 99), { current: null, previous: records })
  assert.deepEqual(splitRecords([], 99), { current: null, previous: [] })
})
