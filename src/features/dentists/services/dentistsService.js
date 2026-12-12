import { ApiService } from '@/api'

const dentistsApi = new ApiService('/dentists')

/**
 * Llamadas al API de odontólogos. `list` la usa cualquier rol, `me` y `myPatients` el odontólogo y el resto el
 * administrador.
 * Para crear un odontólogo se usa usersService.create con el rol DENTIST.
 *
 * Las que cambian la ficha devuelven la ficha completa, igual que `get`:
 * { id, userId, fullName, email, phone, specialtyId, specialty, licenseNumber, status, accountStatus,
 *   upcomingAppointments, services: [{ id, name, status, appointmentCount }],
 *   schedules: [{ dayOfWeek, startTime, endTime }], blocks: [{ id, startsAt, endsAt, reason }],
 *   appointmentsOutsideSchedule: [{ id, patientName, serviceName, startsAt, endsAt, status }] }
 */
export const dentistsService = {
  /** GET /dentists?serviceId= → [{ id, fullName, specialty, licenseNumber }]. Solo los activos. */
  list(params, config) {
    return dentistsApi.get('', { params, ...config })
  },

  /** GET /dentists/all → todos, también los inactivos, con { status, accountStatus }. */
  listAll(config) {
    return dentistsApi.get('/all', config)
  },

  /** GET /dentists/:id → la ficha completa, aunque esté inactivo. */
  get(id, config) {
    return dentistsApi.get(`/${id}`, config)
  },

  /** GET /dentists/me (el odontólogo con sesión) → su ficha con { services, schedules, blocks }. */
  me(config) {
    return dentistsApi.get('/me', config)
  },

  /**
   * GET /dentists/me/patients?search= → pacientes con alguna cita con el odontólogo con sesión:
   * [{ id, fullName, identification, phone, completedCount, lastVisit, nextAppointment }]. Las dos últimas son
   * { appointmentId, startsAt, serviceName, status } o null.
   */
  myPatients(params, config) {
    return dentistsApi.get('/me/patients', { params, ...config })
  },

  /** PUT /dentists/:id { specialtyId, licenseNumber }. 409 si otro odontólogo ya tiene ese colegiado. */
  update(id, body) {
    return dentistsApi.put(`/${id}`, body)
  },

  /** PATCH /dentists/:id/status { status }. 409 al desactivar si tiene citas por atender. */
  setStatus(id, status) {
    return dentistsApi.patch(`/${id}/status`, { status })
  },

  /** PUT /dentists/:id/services { serviceIds } (la lista completa). 409 si se quita uno con el que ya tuvo citas. */
  setServices(id, serviceIds) {
    return dentistsApi.put(`/${id}/services`, { serviceIds })
  },

  /** PUT /dentists/:id/schedules { schedules: [{ dayOfWeek, startTime, endTime }] } (el horario completo). */
  setSchedules(id, schedules) {
    return dentistsApi.put(`/${id}/schedules`, { schedules })
  },

  /**
   * POST /dentists/:id/blocks { startsAt, endsAt, reason } → el bloqueo creado. 409 si choca con otro bloqueo o con
   * citas por atender; con citas, `error.data.appointments` trae las que hay que reprogramar o cancelar.
   */
  addBlock(id, block) {
    return dentistsApi.post(`/${id}/blocks`, block)
  },

  /** DELETE /dentists/:id/blocks/:blockId */
  removeBlock(id, blockId) {
    return dentistsApi.delete(`/${id}/blocks/${blockId}`)
  },
}
