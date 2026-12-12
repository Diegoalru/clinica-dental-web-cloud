import assert from 'node:assert/strict'
import test from 'node:test'
import { dentistPatientActions } from './dentistPatientMapper.js'

const visit = (appointmentId, status) => ({ appointmentId, status, startsAt: '2026-11-20T09:00:00-06:00', serviceName: 'Limpieza' })
const lastVisit = visit(11, 'COMPLETED')

test('un paciente atendido abre el expediente de su última visita', () => {
  assert.deepEqual(dentistPatientActions({ lastVisit, nextAppointment: null }), [
    { appointmentId: 11, status: 'COMPLETED', label: 'Ver expediente' },
  ])
})

test('con una próxima cita que se puede atender, esa acción va primero', () => {
  assert.deepEqual(
    dentistPatientActions({ lastVisit, nextAppointment: visit(20, 'CONFIRMED') }).map(({ appointmentId, label }) => [appointmentId, label]),
    [[20, 'Atender'], [11, 'Ver expediente']],
  )
  assert.equal(dentistPatientActions({ lastVisit: null, nextAppointment: visit(20, 'IN_PROGRESS') })[0].label, 'Continuar atención')
})

test('sin visitas y con la cita pendiente, o sin citas vigentes, no hay nada que abrir', () => {
  assert.deepEqual(dentistPatientActions({ lastVisit: null, nextAppointment: visit(20, 'PENDING') }), [])
  assert.deepEqual(dentistPatientActions({ lastVisit: null, nextAppointment: null }), [])
})
