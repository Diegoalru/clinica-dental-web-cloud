// Valores de los formularios de servicio y especialidad, cuerpos para el API, búsqueda en la lista y textos
// que dependen de los datos. Las extensiones .js en los imports permiten probar este archivo con `node --test`.
import { ENTITY_STATUS } from '../../../constants/appointmentStatus.js'

export const EMPTY_SERVICE_FORM = Object.freeze({
  name: '',
  description: '',
  durationMinutes: '',
  price: '',
  status: ENTITY_STATUS.ACTIVE,
})

export const EMPTY_SPECIALTY_FORM = Object.freeze({ name: '', description: '' })

const trimmed = (value) => (typeof value === 'string' ? value.trim() : value)
const emptyToNull = (value) => trimmed(value) || null

/** Valores iniciales del formulario: vacío para crear, los datos del servicio para editar. */
export function toServiceFormValues(service) {
  if (!service) return { ...EMPTY_SERVICE_FORM }
  return {
    name: service.name,
    description: service.description ?? '',
    durationMinutes: String(service.durationMinutes),
    price: String(service.price),
    status: service.status,
  }
}

/** Cuerpo de POST /services y PUT /services/:id. Los <input> entregan texto; el API espera números. */
export function toServiceBody(values) {
  return {
    name: trimmed(values.name),
    description: emptyToNull(values.description),
    durationMinutes: Number(values.durationMinutes),
    price: Number(values.price),
    status: values.status,
  }
}

/** Cuerpo de POST /specialties. */
export function toSpecialtyBody(values) {
  return { name: trimmed(values.name), description: emptyToNull(values.description) }
}

/** Servicios cuyo nombre contiene el texto, sin distinguir mayúsculas. Sin texto, todos. */
export function filterServices(services, query) {
  const text = query.trim().toLowerCase()
  return text ? services.filter((service) => service.name.toLowerCase().includes(text)) : services
}

/**
 * Aviso del formulario cuando se va a desactivar un servicio que tiene citas por atender, o null si no aplica.
 * El API lo permite, pero no deja reprogramar esas citas mientras el servicio esté inactivo.
 */
export function describeDeactivation(service, nextStatus) {
  const isDeactivating = service?.status === ENTITY_STATUS.ACTIVE && nextStatus === ENTITY_STATUS.INACTIVE
  const count = service?.upcomingAppointments ?? 0
  if (!isDeactivating || count === 0) return null
  return count === 1
    ? 'Este servicio tiene 1 cita por atender. Se puede atender o cancelar, pero no reprogramar mientras el servicio esté inactivo.'
    : `Este servicio tiene ${count} citas por atender. Se pueden atender o cancelar, pero no reprogramar mientras el servicio esté inactivo.`
}

/** Mensaje después de guardar. Un servicio activo sin odontólogos sale en el catálogo, pero nadie lo puede reservar. */
export function describeSavedService(service, created) {
  if (!created) return `Servicio «${service.name}» actualizado.`
  const needsDentists = service.status === ENTITY_STATUS.ACTIVE && service.dentistCount === 0
  return needsDentists
    ? `Servicio «${service.name}» creado. Todavía no se puede reservar: falta asignarle odontólogos, desde Odontólogos.`
    : `Servicio «${service.name}» creado.`
}
