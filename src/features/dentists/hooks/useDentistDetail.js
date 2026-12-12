import { useEffect, useState } from 'react'
import { dentistsService } from '../services/dentistsService'

const NOTHING = { id: null, dentist: null, error: null }

/**
 * Ficha del odontólogo elegido (GET /dentists/:id). Al cambiar de id se descarta la respuesta del anterior.
 * `update(id, cambio)` la reemplaza después de guardar; `cambio` es la ficha nueva o una función (ficha) => ficha.
 * Si mientras tanto se eligió a otro odontólogo, no hace nada.
 * `refreshAppointments()` vuelve a pedir solo las citas fuera del horario (se reprograman en otra pestaña): lo demás
 * no se toca, para no mezclarlo con lo que se está editando. Rechaza con el error si falla.
 */
export function useDentistDetail(id) {
  const [result, setResult] = useState(NOTHING)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (id === null) return undefined
    const controller = new AbortController()
    dentistsService.get(id, { signal: controller.signal })
      .then((dentist) => {
        if (!controller.signal.aborted) setResult({ id, dentist, error: null })
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setResult({ id, dentist: null, error: failure.message })
      })
    return () => controller.abort()
  }, [id, version])

  const isCurrent = result.id === id

  const update = (dentistId, change) =>
    setResult((current) => {
      if (current.id !== dentistId || !current.dentist) return current
      return { ...current, dentist: typeof change === 'function' ? change(current.dentist) : change }
    })

  return {
    dentist: isCurrent ? result.dentist : null,
    error: isCurrent ? result.error : null,
    isLoading: id !== null && !isCurrent,
    update,
    refreshAppointments: async () => {
      const { upcomingAppointments, appointmentsOutsideSchedule } = await dentistsService.get(id)
      update(id, (dentist) => ({ ...dentist, upcomingAppointments, appointmentsOutsideSchedule }))
    },
    retry: () => {
      setResult(NOTHING)
      setVersion((value) => value + 1)
    },
  }
}
