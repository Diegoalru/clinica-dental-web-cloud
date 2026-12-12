import { useEffect, useState } from 'react'
import { dentistsService } from '@/features/dentists/services/dentistsService'

const SEARCH_DELAY_MS = 250

/**
 * Pacientes del odontólogo con sesión (GET /dentists/me/patients). La búsqueda la hace el API, por nombre o
 * identificación, cuando se deja de escribir; mientras tanto se conservan los resultados anteriores.
 */
export function useDentistPatients() {
  const [query, setQuery] = useState('')
  const [version, setVersion] = useState(0)
  // null hasta la primera respuesta. `search` es el texto con el que se obtuvo la lista
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const search = query.trim()

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const timer = setTimeout(() => {
      dentistsService.myPatients({ search: search || undefined }, { signal })
        .then((patients) => {
          if (signal.aborted) return
          setResult({ patients, search })
          setError(null)
        })
        .catch((failure) => {
          if (!signal.aborted) setError(failure.message)
        })
    }, search ? SEARCH_DELAY_MS : 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [search, version])

  return {
    query,
    setQuery,
    patients: result?.patients ?? [],
    isFiltered: Boolean(result?.search),
    isLoading: !result && !error,
    error,
    retry: () => {
      setError(null)
      setVersion((value) => value + 1)
    },
  }
}
