import { useEffect, useState } from 'react'
import { servicesService } from '../services/servicesService'

/**
 * Especialidades para un <Select> (GET /specialties, solo administrador). Se piden una sola vez, cuando
 * `enabled` pasa a true; así un formulario las carga solo si las va a mostrar.
 * Devuelve { options: [{ value, label }], isLoading, error, retry }. `value` es el id como texto.
 */
export function useSpecialties(enabled = true) {
  const [specialties, setSpecialties] = useState(null)
  const [error, setError] = useState(null)
  const [version, setVersion] = useState(0)
  const loaded = specialties !== null

  useEffect(() => {
    if (!enabled || loaded) return undefined
    const controller = new AbortController()
    servicesService.listSpecialties({ signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          setSpecialties(data)
          setError(null)
        }
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure.message)
      })
    return () => controller.abort()
  }, [enabled, loaded, version])

  return {
    options: (specialties ?? []).map((specialty) => ({ value: String(specialty.id), label: specialty.name })),
    isLoading: enabled && !loaded && !error,
    error,
    retry: () => {
      setError(null)
      setVersion((value) => value + 1)
    },
  }
}
