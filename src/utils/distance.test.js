import assert from 'node:assert/strict'
import test from 'node:test'
import { distanceInKm, formatDistance } from './distance.js'

const clinic = { latitude: 9.941283, longitude: -84.077709 }
const cartago = { latitude: 9.8644, longitude: -83.9194 }

const assertClose = (actual, expected, tolerance) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} no está a ${tolerance} de ${expected}`)

test('la distancia de un punto a sí mismo es cero', () => {
  assert.equal(distanceInKm(clinic, clinic), 0)
})

test('un grado de latitud mide unos 111,2 km', () => {
  assertClose(distanceInKm({ latitude: 9, longitude: -84 }, { latitude: 10, longitude: -84 }), 111.19, 0.01)
})

test('un grado de longitud se acorta al alejarse del ecuador', () => {
  assertClose(distanceInKm({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 1 }), 111.19, 0.01)
  assertClose(distanceInKm({ latitude: 60, longitude: 0 }, { latitude: 60, longitude: 1 }), 55.6, 0.01)
})

test('de la clínica a Cartago hay unos 19,3 km, en los dos sentidos', () => {
  assertClose(distanceInKm(clinic, cartago), 19.3, 0.1)
  assertClose(distanceInKm(clinic, cartago), distanceInKm(cartago, clinic), 1e-9)
})

test('los puntos opuestos de la Tierra dan media circunferencia, no NaN', () => {
  const antipode = { latitude: -clinic.latitude, longitude: clinic.longitude + 180 }
  assertClose(distanceInKm(clinic, antipode), Math.PI * 6371, 0.01)
})

test('menos de 1 km se muestra en metros', () => {
  assert.equal(formatDistance(0), '0 m')
  assert.equal(formatDistance(0.35), '350 m')
  assert.equal(formatDistance(0.347), '350 m')
  assert.equal(formatDistance(0.994), '990 m')
})

test('desde 1 km se muestra en kilómetros, con coma decimal', () => {
  assert.equal(formatDistance(0.996), '1 km') // no "1000 m"
  assert.equal(formatDistance(1), '1 km')
  assert.equal(formatDistance(4.2), '4,2 km')
  assert.equal(formatDistance(10.04), '10 km')
  assert.equal(formatDistance(19.46), '19,5 km')
})
