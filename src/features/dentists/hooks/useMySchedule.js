import { useEffect, useState } from 'react'
import { dentistsService } from '../services/dentistsService'
import { toMySchedule } from '../utils/dentistMapper'

/** Ficha del odontólogo con sesión para "Mi horario" (GET /dentists/me): servicios, horario y bloqueos vigentes. */
export function useMySchedule() {
  const [dentist, setDentist] = useState(null)
  const [error, setError] = useState(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    dentistsService.me({ signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setDentist(toMySchedule(data))
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure.message)
      })
    return () => controller.abort()
  }, [version])

  return {
    dentist,
    error,
    retry: () => {
      setError(null)
      setVersion((value) => value + 1)
    },
  }
}
