import { ApiService } from '@/api'

const patientsApi = new ApiService('/patients')

/** Llamadas al API de pacientes. */
export const patientsService = {
  /** GET /patients?search= (hasta 20 pacientes activos) */
  list(params, config) {
    return patientsApi.get('', { params, ...config })
  },

  /** GET /patients/:id */
  get(id, config) {
    return patientsApi.get(`/${id}`, config)
  },

  /** GET /patients/me (el paciente con sesión) */
  me(config) {
    return patientsApi.get('/me', config)
  },

  /** POST /patients: crea solo ficha clínica, sin cuenta del portal. */
  create(form) {
    return patientsApi.post('', form)
  },

  /** PUT /patients/:id */
  update(id, form) {
    return patientsApi.put(`/${id}`, form)
  },

  /** POST /patients/:id/invitation: el token solo aparece en esta respuesta. */
  invite(id) {
    return patientsApi.post(`/${id}/invitation`)
  },
}
