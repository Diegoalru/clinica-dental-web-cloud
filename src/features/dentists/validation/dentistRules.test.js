import assert from 'node:assert/strict'
import test from 'node:test'
import { blockRules, validateProfile, validateSchedules } from './dentistRules.js'

const period = (id, dayOfWeek, startTime, endTime) => ({ id, dayOfWeek, startTime, endTime })

test('validateProfile exige especialidad y un colegiado de hasta 30 caracteres', () => {
  assert.deepEqual(validateProfile({ specialtyId: '1', licenseNumber: 'COL-9001' }), {})
  assert.deepEqual(Object.keys(validateProfile({ specialtyId: '', licenseNumber: '  ' })), ['specialtyId', 'licenseNumber'])
  assert.deepEqual(validateProfile({ specialtyId: '1', licenseNumber: ` ${'1'.repeat(30)} ` }), {})
  assert.match(validateProfile({ specialtyId: '1', licenseNumber: '1'.repeat(31) }).licenseNumber, /30 caracteres/)
})

test('validateSchedules acepta varios tramos, contiguos y en días distintos', () => {
  assert.deepEqual(validateSchedules([]), {})
  assert.deepEqual(
    validateSchedules([
      period(1, 1, '08:00', '12:00'),
      period(2, 1, '12:00', '17:00'),
      period(3, 2, '08:00', '12:00'),
    ]),
    {},
  )
})

test('validateSchedules marca el tramo incompleto o con las horas al revés', () => {
  const errors = validateSchedules([period(1, 1, '', '12:00'), period(2, 2, '12:00', '12:00'), period(3, 3, '13:00', '08:00')])
  assert.match(errors[1], /Complete/)
  assert.match(errors[2], /mayor/)
  assert.match(errors[3], /mayor/)
})

test('validateSchedules marca el traslape en el tramo que empieza después', () => {
  assert.deepEqual(Object.keys(validateSchedules([period(1, 1, '11:00', '15:00'), period(2, 1, '08:00', '12:00')])), ['1'])
})

test('validateSchedules encuentra un traslape aunque no sea con el tramo anterior', () => {
  // El tercero cae dentro del primero; el segundo, más corto, terminó antes
  const errors = validateSchedules([period(1, 1, '08:00', '17:00'), period(2, 1, '09:00', '10:00'), period(3, 1, '11:00', '12:00')])
  assert.deepEqual(Object.keys(errors), ['2', '3'])
})

test('blockRules: el fin debe ser posterior al inicio y futuro', () => {
  const form = { startDate: '2099-01-10', startTime: '08:00', endDate: '2099-01-10', endTime: '09:00' }
  const validate = (changes) => {
    const values = { ...form, ...changes }
    return blockRules.endDate.validate(values.endDate, values)
  }
  assert.equal(validate({}), true)
  assert.match(validate({ endTime: '08:00' }), /posterior/)
  assert.match(validate({ endDate: '2099-01-09' }), /posterior/)
  assert.match(validate({ startDate: '2020-01-01', endDate: '2020-01-02' }), /ya terminó/)
  // Las horas vacías ya tienen su propio mensaje
  assert.equal(validate({ endTime: '' }), true)
})

test('blockRules: un bloqueo dura 366 días como máximo', () => {
  const form = { startDate: '2099-01-10', startTime: '08:00', endDate: '2100-01-11', endTime: '08:00' }
  const validate = (changes) => {
    const values = { ...form, ...changes }
    return blockRules.endDate.validate(values.endDate, values)
  }
  assert.equal(validate({}), true)
  assert.equal(validate({ endTime: '08:01' }), 'El bloqueo no puede durar más de 366 días.')
  assert.match(validate({ endDate: '2206-01-10' }), /366 días/)
  assert.match(validate({ endDate: '9999-12-31' }), /366 días/)
})

test('blockRules: un año de más de 4 dígitos se marca en su campo', () => {
  const form = { startDate: '2099-01-10', startTime: '08:00', endDate: '20990-01-11', endTime: '08:00' }
  assert.equal(blockRules.endDate.validate(form.endDate, form), 'Revise el año.')
  assert.equal(blockRules.startDate.validate('20990-01-10'), 'Revise el año.')
  assert.equal(blockRules.startDate.validate('2099-01-10'), true)
  // El inicio ya tiene su propio mensaje
  assert.equal(blockRules.endDate.validate('2099-01-11', { ...form, startDate: '20990-01-10' }), true)
})

test('blockRules: motivo de hasta 255 caracteres', () => {
  assert.equal(blockRules.reason.validate('a'.repeat(255)), true)
  assert.match(blockRules.reason.validate('a'.repeat(256)), /255/)
})
