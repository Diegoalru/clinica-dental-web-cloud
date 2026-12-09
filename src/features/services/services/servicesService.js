import { ApiService } from '@/api'

const servicesApi = new ApiService('/services')
const specialtiesApi = new ApiService('/specialties')

/**
 * Llamadas al API del catálogo de servicios y especialidades. Todas, menos `list`, son solo para el administrador.
 */
export const servicesService = {
  /**
   * GET /services → [{ id, name, description, durationMinutes, price }]. Solo los activos, para cualquier rol:
   * es la lista del catálogo del paciente y de las pantallas de reserva.
   */
  list(params, config) {
    return servicesApi.get('', { params, ...config })
  },

  /**
   * GET /services/all → todos, también los inactivos, con { status, dentistCount, upcomingAppointments }.
   * dentistCount: odontólogos activos que lo ofrecen; upcomingAppointments: citas por atender.
   */
  listAll(config) {
    return servicesApi.get('/all', config)
  },

  /**
   * POST /services { name, description, durationMinutes, price, status } → el servicio creado.
   * 409 si ya existe uno con ese nombre.
   */
  create(body) {
    return servicesApi.post('', body)
  },

  /**
   * PUT /services/:id, con el mismo cuerpo que `create` → el servicio actualizado. Las citas ya agendadas
   * conservan su precio y su hora de fin. 409 si otro servicio ya tiene ese nombre.
   */
  update(id, body) {
    return servicesApi.put(`/${id}`, body)
  },

  /** GET /specialties → [{ id, name, description, dentistCount }] */
  listSpecialties(config) {
    return specialtiesApi.get('', config)
  },

  /** POST /specialties { name, description } → la especialidad creada. 409 si ya existe una con ese nombre. */
  createSpecialty(body) {
    return specialtiesApi.post('', body)
  },
}
