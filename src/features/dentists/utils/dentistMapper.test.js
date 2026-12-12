import assert from 'node:assert/strict'
import test from 'node:test'
import {
  changedSections,
  dentistInitial,
  describeMissingSetup,
  describeServiceOption,
  filterDentists,
  insertBlock,
  overallStatus,
  suggestPeriod,
  toBlockBody,
  toDraft,
  toMySchedule,
  toProfileBody,
  toScheduleItems,
} from './dentistMapper.js'

// Ficha tal como la devuelve GET /dentists/:id (solo lo que usa el mapper)
const ana = {
  id: 1,
  fullName: 'Dra. Ana Mora',
  specialtyId: 1,
  specialty: 'Odontología general',
  licenseNumber: 'COL-9001',
  status: 'ACTIVE',
  accountStatus: 'ACTIVE',
  services: [
    { id: 4, name: 'Extracción dental', status: 'ACTIVE', appointmentCount: 2 },
    { id: 6, name: 'Blanqueamiento dental', status: 'ACTIVE', appointmentCount: 0 },
  ],
  schedules: [
    { dayOfWeek: 1, startTime: '08:00', endTime: '12:00' },
    { dayOfWeek: 1, startTime: '13:00', endTime: '17:00' },
  ],
}
const marta = { id: 3, fullName: 'Dra. Marta Vega', specialty: 'Endodoncia', licenseNumber: 'COL-9003' }

const ids = (dentists) => dentists.map((dentist) => dentist.id)

test('filterDentists busca por nombre, especialidad o colegiado, sin mayúsculas ni tildes', () => {
  const list = [ana, marta]
  assert.deepEqual(ids(filterDentists(list, 'MARTA')), [3])
  assert.deepEqual(ids(filterDentists(list, 'odontologia')), [1])
  assert.deepEqual(ids(filterDentists(list, ' 9003 ')), [3])
  assert.deepEqual(ids(filterDentists(list, '  ')), [1, 3])
  assert.deepEqual(ids(filterDentists(list, 'ortodoncia')), [])
})

test('dentistInitial no usa la D de "Dr." ni "Dra."', () => {
  assert.equal(dentistInitial('Dra. Ana Mora'), 'A')
  assert.equal(dentistInitial('Dr. Luis Rojas'), 'L')
  assert.equal(dentistInitial('Drake Solís'), 'D')
})

test('overallStatus: activo solo con la ficha y la cuenta activas', () => {
  assert.equal(overallStatus(ana), 'ACTIVE')
  assert.equal(overallStatus({ ...ana, status: 'INACTIVE' }), 'INACTIVE')
  assert.equal(overallStatus({ ...ana, accountStatus: 'INACTIVE' }), 'INACTIVE')
})

test('changedSections: un borrador recién creado no tiene cambios', () => {
  assert.deepEqual(changedSections(toDraft(ana), ana), [])
})

test('changedSections detecta solo lo que cambió, en el orden en que se guarda', () => {
  const draft = toDraft(ana)
  assert.deepEqual(changedSections({ ...draft, services: [4] }, ana), ['services'])
  assert.deepEqual(
    changedSections({ ...draft, profile: { ...draft.profile, specialtyId: '2' }, schedules: [] }, ana),
    ['profile', 'schedules'],
  )
})

test('changedSections ignora el orden, los ids locales y los espacios del colegiado', () => {
  const draft = toDraft(ana)
  const same = {
    profile: { ...draft.profile, licenseNumber: ' COL-9001 ' },
    services: [6, 4],
    // Quitar un tramo y volver a agregarlo igual
    schedules: [draft.schedules[1], { id: 999, dayOfWeek: 1, startTime: '08:00', endTime: '12:00' }],
  }
  assert.deepEqual(changedSections(same, ana), [])
})

test('toDraft da un id distinto a cada tramo', () => {
  const [first, second] = toDraft(ana).schedules
  assert.notEqual(first.id, second.id)
})

test('toProfileBody convierte la especialidad a número y recorta el colegiado', () => {
  assert.deepEqual(toProfileBody({ specialtyId: '2', licenseNumber: ' COL-1 ' }), { specialtyId: 2, licenseNumber: 'COL-1' })
})

test('toScheduleItems ordena por día y hora, y quita el id local', () => {
  assert.deepEqual(
    toScheduleItems([
      { id: 3, dayOfWeek: 2, startTime: '08:00', endTime: '12:00' },
      { id: 2, dayOfWeek: 1, startTime: '13:00', endTime: '17:00' },
      { id: 1, dayOfWeek: 1, startTime: '08:00', endTime: '12:00' },
    ]),
    [
      { dayOfWeek: 1, startTime: '08:00', endTime: '12:00' },
      { dayOfWeek: 1, startTime: '13:00', endTime: '17:00' },
      { dayOfWeek: 2, startTime: '08:00', endTime: '12:00' },
    ],
  )
})

test('suggestPeriod no propone un tramo traslapado con los del día', () => {
  const on = (...periods) => periods.map(([startTime, endTime]) => ({ dayOfWeek: 1, startTime, endTime }))
  const suggest = (schedules) => {
    const { dayOfWeek, startTime, endTime } = suggestPeriod(schedules, 1)
    assert.equal(dayOfWeek, 1)
    return [startTime, endTime]
  }
  assert.deepEqual(suggest([]), ['08:00', '12:00'])
  assert.deepEqual(suggest([{ dayOfWeek: 2, startTime: '08:00', endTime: '17:00' }]), ['08:00', '12:00'])
  assert.deepEqual(suggest(on(['08:00', '12:00'])), ['13:00', '17:00'])
  assert.deepEqual(suggest(on(['13:00', '17:30'], ['08:00', '12:00'])), ['17:30', '18:30'])
  assert.deepEqual(suggest(on(['08:00', '23:30'])), ['', ''])
})

test('toBlockBody manda las fechas sin zona y el motivo vacío como null', () => {
  const values = { startDate: '2026-12-21', startTime: '08:00', endDate: '2026-12-22', endTime: '17:00', reason: '  ' }
  assert.deepEqual(toBlockBody(values), { startsAt: '2026-12-21T08:00:00', endsAt: '2026-12-22T17:00:00', reason: null })
  assert.equal(toBlockBody({ ...values, reason: ' Vacaciones ' }).reason, 'Vacaciones')
})

test('insertBlock conserva el orden por inicio', () => {
  const block = (id, startsAt) => ({ id, startsAt })
  const blocks = [block(1, '2026-12-10T08:00:00-06:00'), block(2, '2026-12-20T08:00:00-06:00')]
  assert.deepEqual(insertBlock(blocks, block(3, '2026-12-15T08:00:00-06:00')).map((item) => item.id), [1, 3, 2])
})

test('describeServiceOption bloquea los servicios con los que ya hubo citas', () => {
  const extraction = describeServiceOption({ id: 4, status: 'ACTIVE' }, ana, true)
  assert.equal(extraction.locked, true)
  assert.match(extraction.description, /ya tiene 2 citas/)

  assert.deepEqual(describeServiceOption({ id: 6, status: 'ACTIVE' }, ana, true), { locked: false, description: undefined })

  // Todavía no habilitado para el odontólogo
  const inactive = describeServiceOption({ id: 9, status: 'INACTIVE' }, ana, false)
  assert.equal(inactive.locked, false)
  assert.match(inactive.description, /Servicio inactivo/)
})

test('describeServiceOption deja volver a marcar un servicio que recibió una cita después de desmarcarlo', () => {
  const extraction = describeServiceOption({ id: 4, status: 'ACTIVE' }, ana, false)
  assert.equal(extraction.locked, false)
  assert.match(extraction.description, /^Vuelva a marcarlo: ya tiene 2 citas/)
})

test('describeMissingSetup dice qué falta para poder reservar', () => {
  assert.equal(describeMissingSetup(ana), null)
  assert.match(describeMissingSetup({ ...ana, schedules: [] }), /falta asignarle un horario\./)
  assert.match(describeMissingSetup({ ...ana, services: [], schedules: [] }), /un servicio activo y un horario\./)
  assert.match(
    describeMissingSetup({ ...ana, services: [{ id: 1, status: 'INACTIVE', appointmentCount: 0 }] }),
    /falta asignarle un servicio activo\./,
  )
  // Inactivo: no se ofrece de todos modos
  assert.equal(describeMissingSetup({ ...ana, status: 'INACTIVE', schedules: [] }), null)
})

test('mi horario deja los bloqueos que no han terminado y da un id a cada tramo', () => {
  const profile = {
    id: 1,
    services: [{ id: 2, name: 'Limpieza dental' }],
    schedules: [
      { dayOfWeek: 1, startTime: '08:00', endTime: '12:00' },
      { dayOfWeek: 1, startTime: '13:00', endTime: '17:00' },
    ],
    blocks: [
      { id: 1, startsAt: '2026-11-19T08:00:00-06:00', endsAt: '2026-11-20T09:00:00-06:00' },
      { id: 2, startsAt: '2026-11-20T08:00:00-06:00', endsAt: '2026-11-20T09:01:00-06:00' },
      { id: 3, startsAt: '2026-12-21T00:00:00-06:00', endsAt: '2026-12-26T00:00:00-06:00' },
    ],
  }
  // 09:00 en Costa Rica: el primero acaba de terminar y el segundo sigue vigente
  const schedule = toMySchedule(profile, new Date('2026-11-20T15:00:00Z'))

  assert.deepEqual(schedule.blocks.map((block) => block.id), [2, 3])
  assert.deepEqual(schedule.schedules.map((period) => period.id), ['1-08:00', '1-13:00'])
  assert.deepEqual(schedule.services, profile.services)
})
