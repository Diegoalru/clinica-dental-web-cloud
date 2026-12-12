import { ApiService } from '@/api'

const usersApi = new ApiService('/users')
// El personal se crea con el endpoint de autenticación, que también arma el perfil del odontólogo
const authApi = new ApiService('/auth')

/**
 * Llamadas al API de cuentas de acceso. Todas son solo para el administrador.
 */
export const usersService = {
  /**
   * GET /users?search=&role=&status=&page=&pageSize=
   * → { items: [{ id, fullName, email, phone, role, status, createdAt }], page, pageSize, totalCount }
   */
  list(params, config) {
    return usersApi.get('', { params, ...config })
  },

  /**
   * POST /auth/staff { fullName, email, phone, password, role, licenseNumber, idSpecialty }.
   * role: ADMIN, RECEPTIONIST o DENTIST; licenseNumber e idSpecialty solo para DENTIST.
   * → { id, fullName, email, role, patientId, dentistId }. 409 si el correo o el colegiado ya existen.
   */
  create(body) {
    return authApi.post('/staff', body)
  },

  /**
   * PUT /users/:id { fullName, email, phone, role, newPassword }. newPassword null conserva la contraseña.
   * → la cuenta actualizada. 409 si es un paciente, si el rol no se puede cambiar o si el correo ya existe.
   */
  update(id, body) {
    return usersApi.put(`/${id}`, body)
  },

  /**
   * PATCH /users/:id/status { status: 'ACTIVE' | 'INACTIVE' } → la cuenta actualizada.
   * 409 si es la propia cuenta, el último administrador activo o un odontólogo con citas por atender.
   */
  setStatus(id, status) {
    return usersApi.patch(`/${id}/status`, { status })
  },
}
