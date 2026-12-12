import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ALL,
  CREATABLE_ROLES,
  describeDeactivation,
  lastPage,
  roleFieldFor,
  rowActionsFor,
  toCreateStaffBody,
  toUpdateUserBody,
  toUserFormValues,
  toUserListParams,
  USER_PAGE_SIZE,
} from './userMapper.js'

// Cuenta tal como la devuelve GET /users
const receptionist = {
  id: 2,
  fullName: 'Lucía Prado',
  email: 'recepcion@clinica.example',
  phone: null,
  role: 'RECEPTIONIST',
  status: 'ACTIVE',
  createdAt: '2026-10-10T09:00:00-06:00',
}
const dentist = { ...receptionist, id: 3, fullName: 'Dra. Ana Mora', role: 'DENTIST' }
const patient = { ...receptionist, id: 6, fullName: 'Sofía Castro', role: 'PATIENT' }
const me = { ...receptionist, id: 1, fullName: 'Carlos Vargas', role: 'ADMIN' }

const staffForm = {
  fullName: '  Nueva Persona ',
  email: ' nueva@clinica.example ',
  phone: '  ',
  role: 'RECEPTIONIST',
  password: 'Clave2026x',
  confirmPassword: 'Clave2026x',
  newPassword: '',
  licenseNumber: 'COL-1',
  idSpecialty: '2',
}

test('toUserListParams no envía los filtros en "Todos" ni la búsqueda vacía', () => {
  assert.deepEqual(toUserListParams({ search: '   ', role: ALL, status: ALL, page: 1 }), {
    search: undefined,
    role: undefined,
    status: undefined,
    page: 1,
    pageSize: USER_PAGE_SIZE,
  })
})

test('toUserListParams recorta la búsqueda y envía rol y estado', () => {
  const params = toUserListParams({ search: ' mora ', role: 'DENTIST', status: 'INACTIVE', page: 3 })
  assert.deepEqual(params, { search: 'mora', role: 'DENTIST', status: 'INACTIVE', page: 3, pageSize: USER_PAGE_SIZE })
})

test('lastPage es al menos 1', () => {
  assert.equal(lastPage(0), 1)
  assert.equal(lastPage(20), 1)
  assert.equal(lastPage(21), 2)
})

test('toUserFormValues precarga la cuenta, con teléfono vacío y sin contraseñas', () => {
  const values = toUserFormValues(receptionist)
  assert.equal(values.fullName, 'Lucía Prado')
  assert.equal(values.phone, '')
  assert.equal(values.role, 'RECEPTIONIST')
  assert.equal(values.newPassword, '')
  assert.equal(toUserFormValues(null).role, '')
})

test('toCreateStaffBody recorta, quita la confirmación y no envía datos de odontólogo a otro rol', () => {
  const body = toCreateStaffBody(staffForm)
  assert.deepEqual(body, {
    fullName: 'Nueva Persona',
    email: 'nueva@clinica.example',
    phone: null,
    password: 'Clave2026x',
    role: 'RECEPTIONIST',
    licenseNumber: null,
    idSpecialty: null,
  })
  assert.equal('confirmPassword' in body, false)
})

test('toCreateStaffBody envía especialidad (número) y colegiado para un odontólogo', () => {
  const body = toCreateStaffBody({ ...staffForm, role: 'DENTIST', licenseNumber: ' COL-9999 ' })
  assert.equal(body.licenseNumber, 'COL-9999')
  assert.equal(body.idSpecialty, 2)
})

test('toUpdateUserBody: contraseña vacía es null y el rol bloqueado conserva el actual', () => {
  const values = { ...toUserFormValues(dentist), role: undefined, phone: ' 8888-0000 ' }
  assert.deepEqual(toUpdateUserBody(values, dentist, true), {
    fullName: 'Dra. Ana Mora',
    email: 'recepcion@clinica.example',
    phone: '8888-0000',
    role: 'DENTIST',
    newPassword: null,
  })
})

test('toUpdateUserBody envía el rol elegido y la nueva contraseña sin recortar', () => {
  const values = { ...toUserFormValues(receptionist), role: 'ADMIN', newPassword: ' Clave2026x' }
  const body = toUpdateUserBody(values, receptionist, false)
  assert.equal(body.role, 'ADMIN')
  assert.equal(body.newPassword, ' Clave2026x')
})

test('roleFieldFor al crear ofrece los tres roles del personal, sin paciente', () => {
  const field = roleFieldFor(null, me.id)
  assert.deepEqual(field.options.map((option) => option.value), [...CREATABLE_ROLES])
  assert.equal(field.locked, false)
})

test('roleFieldFor bloquea el propio rol y el de odontólogo; intercambia administrador y recepcionista', () => {
  assert.equal(roleFieldFor(me, me.id).locked, true)
  assert.equal(roleFieldFor(me, me.id).hint, 'No puede cambiar su propio rol.')

  const dentistField = roleFieldFor(dentist, me.id)
  assert.equal(dentistField.locked, true)
  assert.deepEqual(dentistField.options.map((option) => option.value), ['DENTIST'])

  const receptionistField = roleFieldFor(receptionist, me.id)
  assert.equal(receptionistField.locked, false)
  assert.match(receptionistField.hint, /se cierra la sesión/)
  assert.deepEqual(receptionistField.options.map((option) => option.value), ['ADMIN', 'RECEPTIONIST'])
})

test('rowActionsFor: el paciente no se edita y nadie se desactiva a sí mismo', () => {
  assert.equal(rowActionsFor(patient, me.id).canEdit, false)
  assert.equal(rowActionsFor(patient, me.id).canDeactivate, true)

  const own = rowActionsFor(me, me.id)
  assert.equal(own.isSelf, true)
  assert.equal(own.canEdit, true)
  assert.equal(own.canDeactivate, false)

  const inactive = rowActionsFor({ ...receptionist, status: 'INACTIVE' }, me.id)
  assert.equal(inactive.canDeactivate, false)
  assert.equal(inactive.canActivate, true)
})

test('describeDeactivation explica la consecuencia según el rol', () => {
  assert.match(describeDeactivation(dentist), /agendar citas/)
  assert.match(describeDeactivation(patient), /Su ficha y sus citas no cambian/)
  assert.match(describeDeactivation(receptionist), /^Lucía Prado no podrá iniciar sesión\. Si tiene una sesión abierta, se cerrará\.$/)
})
