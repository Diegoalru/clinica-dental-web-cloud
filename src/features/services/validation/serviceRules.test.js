import assert from 'node:assert/strict'
import test from 'node:test'
import { serviceRules, specialtyRules } from './serviceRules.js'

// Una regla devuelve true si el valor es válido y el mensaje si no lo es
const isValid = (rule, value) => rule.validate(value) === true

test('el nombre es obligatorio, aunque tenga espacios, y tiene el largo de la columna', () => {
  assert.equal(serviceRules.name.validate('   '), 'El nombre es obligatorio.')
  assert.equal(isValid(serviceRules.name, 'a'.repeat(120)), true)
  assert.equal(isValid(serviceRules.name, 'a'.repeat(121)), false)
  assert.equal(isValid(specialtyRules.name, 'a'.repeat(100)), true)
  assert.equal(isValid(specialtyRules.name, 'a'.repeat(101)), false)
})

test('la descripción es opcional y tiene el largo de la columna', () => {
  assert.equal(isValid(serviceRules.description, ''), true)
  assert.equal(isValid(serviceRules.description, 'a'.repeat(501)), false)
  assert.equal(isValid(specialtyRules.description, 'a'.repeat(301)), false)
})

test('la duración es un entero entre 5 y 480', () => {
  for (const value of ['5', '45', '480']) assert.equal(isValid(serviceRules.durationMinutes, value), true, value)
  for (const value of ['0', '4', '481', '-30', '30.5', 'abc']) {
    assert.equal(isValid(serviceRules.durationMinutes, value), false, value)
  }
})

test('el precio va de 0 al máximo de la columna, con 2 decimales', () => {
  for (const value of ['0', '25000', '25000.55', '0.07', '99999999.99']) {
    assert.equal(isValid(serviceRules.price, value), true, value)
  }
  for (const value of ['-1', '100000000', '25000.555', 'abc']) {
    assert.equal(isValid(serviceRules.price, value), false, value)
  }
})
