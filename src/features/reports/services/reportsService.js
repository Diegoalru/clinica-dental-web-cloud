import { ApiService } from '@/api'

const reportsApi = new ApiService('/reports')

/**
 * Llamadas al API de reportes (solo administrador).
 */
export const reportsService = {
  /**
   * GET /reports/appointments?from=&to=&dentistId=&serviceId=&status=
   * from y to son días "AAAA-MM-DD" de Costa Rica, con los dos extremos incluidos (un año como máximo).
   * Responde los totales por estado, el total del período anterior, la serie por semana o mes y los desgloses
   * por odontólogo y servicio. Adaptar con toReportView (utils/reportMapper.js).
   */
  summary(params, config) {
    return reportsApi.get('/appointments', { params, ...config })
  },

  /** GET /reports/filters: todos los odontólogos y servicios { id, name, status }, también los inactivos. */
  filters(config) {
    return reportsApi.get('/filters', config)
  },
}
