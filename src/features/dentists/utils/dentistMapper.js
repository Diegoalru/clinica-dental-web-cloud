// Búsqueda en la lista de odontólogos, borrador del editor, cuerpos para el API y textos que dependen de los datos.
// Las extensiones .js en los imports permiten probar este archivo con `node --test`.
import { ENTITY_STATUS } from '../../../constants/appointmentStatus.js'
import { parseClinicDate, toApiDateTime } from '../../../utils/clinicTime.js'

/** Secciones del editor que se guardan con "Guardar", en el orden en que se envían. */
export const SECTION = Object.freeze({ PROFILE: 'profile', SERVICES: 'services', SCHEDULES: 'schedules' })

export const SECTION_LABELS = Object.freeze({
  [SECTION.PROFILE]: 'el perfil',
  [SECTION.SERVICES]: 'los servicios',
  [SECTION.SCHEDULES]: 'el horario',
})

export const EMPTY_BLOCK_FORM = Object.freeze({
  startDate: '',
  startTime: '08:00',
  endDate: '',
  endTime: '17:00',
  reason: '',
})

const trimmed = (value) => (typeof value === 'string' ? value.trim() : value)
// "Odontología" → "odontologia": se busca sin distinguir mayúsculas ni tildes
const searchable = (value) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** Odontólogos cuyo nombre, especialidad o colegiado contiene el texto. Sin texto, todos. */
export function filterDentists(dentists, query) {
  const text = searchable(query.trim())
  if (!text) return dentists
  return dentists.filter((dentist) =>
    [dentist.fullName, dentist.specialty, dentist.licenseNumber].some((value) => searchable(value).includes(text)),
  )
}

/** Inicial para el avatar, sin el "Dr." o "Dra." que suele venir en el nombre. */
export function dentistInitial(fullName) {
  return fullName.replace(/^dra?\.?\s+/i, '').charAt(0).toUpperCase()
}

/** Solo se ofrece para agendar si la ficha y la cuenta de acceso están activas. */
export function overallStatus(dentist) {
  const active = dentist.status === ENTITY_STATUS.ACTIVE && dentist.accountStatus === ENTITY_STATUS.ACTIVE
  return active ? ENTITY_STATUS.ACTIVE : ENTITY_STATUS.INACTIVE
}

// ---------- Borrador ----------

// Los tramos del API no traen id; la tabla necesita uno para saber cuál se edita
let nextPeriodId = 1
const withId = (period) => ({ ...period, id: nextPeriodId++ })

/** Copia editable de la ficha. Las secciones se llaman igual que en SECTION. */
export function toDraft(dentist) {
  return {
    [SECTION.PROFILE]: { specialtyId: String(dentist.specialtyId), licenseNumber: dentist.licenseNumber },
    [SECTION.SERVICES]: dentist.services.map((service) => service.id),
    [SECTION.SCHEDULES]: dentist.schedules.map(withId),
  }
}

/** Cuerpo de PUT /dentists/:id. */
export function toProfileBody(profile) {
  return { specialtyId: Number(profile.specialtyId), licenseNumber: trimmed(profile.licenseNumber) }
}

/** Tramos para PUT /dentists/:id/schedules, en orden y sin el id local. */
export function toScheduleItems(schedules) {
  return schedules
    .map(({ dayOfWeek, startTime, endTime }) => ({ dayOfWeek, startTime, endTime }))
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime))
}

/** Secciones del borrador que cambiaron respecto a lo guardado. El orden de los servicios o tramos no cuenta. */
export function changedSections(draft, dentist) {
  const saved = toDraft(dentist)
  const same = (toComparable, section) =>
    JSON.stringify(toComparable(draft[section])) === JSON.stringify(toComparable(saved[section]))
  const comparable = {
    [SECTION.PROFILE]: toProfileBody,
    [SECTION.SERVICES]: (ids) => [...ids].sort((a, b) => a - b),
    [SECTION.SCHEDULES]: toScheduleItems,
  }
  return Object.values(SECTION).filter((section) => !same(comparable[section], section))
}

/**
 * Tramo que se propone al agregar uno a un día: 08:00–12:00 si está vacío, la tarde si solo tiene la mañana, o la
 * hora siguiente al último. Si ya no cabe en el día, va en blanco. Así no nace traslapado con los otros.
 */
export function suggestPeriod(schedules, dayOfWeek) {
  const ends = schedules.filter((item) => item.dayOfWeek === dayOfWeek).map((item) => item.endTime)
  const lastEnd = ends.sort().at(-1)
  let period
  if (!lastEnd) period = { startTime: '08:00', endTime: '12:00' }
  else if (lastEnd <= '13:00') period = { startTime: '13:00', endTime: '17:00' }
  else if (lastEnd < '23:00') {
    const nextHour = String(Number(lastEnd.slice(0, 2)) + 1).padStart(2, '0')
    period = { startTime: lastEnd, endTime: `${nextHour}${lastEnd.slice(2)}` }
  } else period = { startTime: '', endTime: '' }
  return withId({ dayOfWeek, ...period })
}

// ---------- Bloqueos ----------

/** Cuerpo de POST /dentists/:id/blocks. Las fechas van sin zona: el API las toma como hora de Costa Rica. */
export function toBlockBody(values) {
  return {
    startsAt: toApiDateTime(values.startDate, values.startTime),
    endsAt: toApiDateTime(values.endDate, values.endTime),
    reason: trimmed(values.reason) || null,
  }
}

/** Agrega el bloqueo recién creado sin perder el orden por inicio. El API los manda todos con el mismo desfase. */
export function insertBlock(blocks, block) {
  return [...blocks, block].sort((a, b) => a.startsAt.localeCompare(b.startsAt))
}

// ---------- Mi horario ----------

/**
 * Adapta GET /dentists/me para "Mi horario": solo los bloqueos que no han terminado (el API manda también los de los
 * últimos días, para la agenda) y un id por tramo, que el API no trae y la tabla usa como clave.
 */
export function toMySchedule(dentist, now = new Date()) {
  return {
    ...dentist,
    schedules: dentist.schedules.map((period) => ({ ...period, id: `${period.dayOfWeek}-${period.startTime}` })),
    blocks: dentist.blocks.filter((block) => parseClinicDate(block.endsAt) > now),
  }
}

// ---------- Textos ----------

const appointments = (count) => (count === 1 ? '1 cita' : `${count} citas`)

/**
 * Casilla de un servicio del catálogo. Uno ya habilitado con el que hubo citas no se puede quitar: la base guarda
 * la pareja odontólogo-servicio en cada cita. Si la cita llegó después de desmarcarlo (`selected` es lo que dice el
 * borrador), la casilla sigue libre para poder volver a marcarlo.
 */
export function describeServiceOption(service, dentist, selected) {
  const count = dentist.services.find((item) => item.id === service.id)?.appointmentCount ?? 0
  const notes = []
  if (service.status === ENTITY_STATUS.INACTIVE) notes.push('Servicio inactivo: no se ofrece al agendar.')
  if (count > 0)
    notes.push(`${selected ? 'No se puede quitar' : 'Vuelva a marcarlo'}: ya tiene ${appointments(count)} con este servicio.`)
  return { locked: selected && count > 0, description: notes.join(' ') || undefined }
}

/** Qué le falta a un odontólogo activo para poder reservarle citas, o null si no le falta nada. */
export function describeMissingSetup(dentist) {
  if (overallStatus(dentist) !== ENTITY_STATUS.ACTIVE) return null
  const hasServices = dentist.services.some((service) => service.status === ENTITY_STATUS.ACTIVE)
  const missing = [!hasServices && 'un servicio activo', dentist.schedules.length === 0 && 'un horario'].filter(Boolean)
  return missing.length > 0 ? `Todavía no se puede reservar con este odontólogo: falta asignarle ${missing.join(' y ')}.` : null
}

/** Título del aviso de citas que no caben en la jornada. */
export function describeOutsideSchedule(count) {
  return count === 1
    ? 'Hay 1 cita fuera del horario semanal'
    : `Hay ${count} citas fuera del horario semanal`
}
