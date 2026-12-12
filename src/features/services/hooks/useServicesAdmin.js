import { useReloadableList } from '@/hooks/useReloadableList'
import { servicesService } from '../services/servicesService'

/**
 * Datos de Servicios y especialidades (administración): todos los servicios (GET /services/all) y las
 * especialidades (GET /specialties). Cada lista carga, falla y se recarga por su cuenta.
 */
export function useServicesAdmin() {
  return {
    services: useReloadableList(servicesService.listAll),
    specialties: useReloadableList(servicesService.listSpecialties),
  }
}
