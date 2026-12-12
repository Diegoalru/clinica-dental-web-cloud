import assert from 'node:assert/strict'
import test from 'node:test'
import {
  describeDeactivation,
  describeSavedService,
  filterServices,
  toServiceBody,
  toServiceFormValues,
  toSpecialtyBody,
} from './serviceMapper.js'

// Servicio tal como lo devuelve GET /services/all
const cleaning = {
  id: 1,
  name: 'Limpieza dental',
  description: 'Profilaxis y remoción de sarro',
  durationMinutes: 30,
  price: 25000,
  status: 'ACTIVE',
  dentistCount: 2,
  upcomingAppointments: 3,
}

test('toServiceFormValues: vacío y activo al crear', () => {
  assert.deepEqual(toServiceFormValues(null), {
    name: '',
    description: '',
    durationMinutes: '',
    price: '',
    status: 'ACTIVE',
  })
})

test('toServiceFormValues precarga solo los campos del formulario, con la descripción vacía si es null', () => {
  assert.deepEqual(toServiceFormValues({ ...cleaning, description: null }), {
    name: 'Limpieza dental',
    description: '',
    durationMinutes: '30',
    price: '25000',
    status: 'ACTIVE',
  })
})

test('toServiceBody recorta los textos y envía números', () => {
  const body = toServiceBody({
    name: '  Ortodoncia ',
    description: '   ',
    durationMinutes: '45',
    price: '20000.50',
    status: 'INACTIVE',
  })
  assert.deepEqual(body, {
    name: 'Ortodoncia',
    description: null,
    durationMinutes: 45,
    price: 20000.5,
    status: 'INACTIVE',
  })
})

test('toServiceBody de un servicio sin cambios no envía id ni conteos', () => {
  assert.deepEqual(Object.keys(toServiceBody(toServiceFormValues(cleaning))), [
    'name',
    'description',
    'durationMinutes',
    'price',
    'status',
  ])
})

test('toSpecialtyBody recorta y envía null si no hay descripción', () => {
  assert.deepEqual(toSpecialtyBody({ name: ' Periodoncia ', description: '' }), {
    name: 'Periodoncia',
    description: null,
  })
})

test('filterServices busca por nombre sin distinguir mayúsculas', () => {
  const services = [cleaning, { ...cleaning, id: 2, name: 'Endodoncia' }]
  assert.deepEqual(filterServices(services, ' LIMPIEZA ').map((service) => service.id), [1])
  assert.equal(filterServices(services, '   ').length, 2)
  assert.equal(filterServices(services, 'corona').length, 0)
})

test('describeDeactivation avisa solo al pasar de activo a inactivo con citas por atender', () => {
  assert.match(describeDeactivation(cleaning, 'INACTIVE'), /3 citas por atender/)
  assert.match(describeDeactivation({ ...cleaning, upcomingAppointments: 1 }, 'INACTIVE'), /1 cita por atender/)
  assert.equal(describeDeactivation({ ...cleaning, upcomingAppointments: 0 }, 'INACTIVE'), null)
  assert.equal(describeDeactivation(cleaning, 'ACTIVE'), null)
  assert.equal(describeDeactivation({ ...cleaning, status: 'INACTIVE' }, 'INACTIVE'), null)
  assert.equal(describeDeactivation(null, 'INACTIVE'), null)
})

test('describeSavedService avisa si un servicio nuevo y activo no tiene odontólogos', () => {
  const created = { ...cleaning, dentistCount: 0 }
  assert.match(describeSavedService(created, true), /falta asignarle odontólogos/)
  assert.equal(describeSavedService({ ...created, status: 'INACTIVE' }, true), 'Servicio «Limpieza dental» creado.')
  assert.equal(describeSavedService(created, false), 'Servicio «Limpieza dental» actualizado.')
})
