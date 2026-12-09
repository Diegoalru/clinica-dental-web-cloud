import { useEffect, useState } from 'react'
import { usersService } from '../services/usersService'
import { ALL, lastPage, toUserListParams } from '../utils/userMapper'

const SEARCH_DELAY_MS = 250

/**
 * Lista paginada de cuentas (GET /users) con búsqueda, filtro por rol y por estado.
 * Cambiar un filtro vuelve a la primera página; la búsqueda espera a que se deje de escribir.
 */
export function useUsersList() {
  const [search, setSearch] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [role, setRole] = useState(ALL)
  const [status, setStatus] = useState(ALL)
  const [page, setPage] = useState(1)
  const [result, setResult] = useState({ items: [], totalCount: 0 })
  const [error, setError] = useState(null)
  const [version, setVersion] = useState(0)
  // Está cargando mientras la última respuesta (o error) no sea de la consulta actual
  const requestKey = `${appliedSearch}|${role}|${status}|${page}|${version}`
  const [settledKey, setSettledKey] = useState(null)
  const isLoading = settledKey !== requestKey

  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedSearch(search)
      setPage(1)
    }, search ? SEARCH_DELAY_MS : 0)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    const controller = new AbortController()
    usersService.list(toUserListParams({ search: appliedSearch, role, status, page }), { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return
        // La página quedó vacía (por ejemplo, al desactivar el último de la página con el filtro "Activos")
        const last = lastPage(data.totalCount)
        if (page > last) {
          setPage(last)
          return
        }
        setResult({ items: data.items, totalCount: data.totalCount })
        setError(null)
        setSettledKey(requestKey)
      })
      .catch((failure) => {
        if (controller.signal.aborted) return
        setError(failure.message)
        setSettledKey(requestKey)
      })
    return () => controller.abort()
  }, [appliedSearch, role, status, page, version, requestKey])

  const reload = () => setVersion((value) => value + 1)

  return {
    users: result.items,
    totalCount: result.totalCount,
    search,
    setSearch,
    role,
    setRole: (value) => {
      setRole(value)
      setPage(1)
    },
    status,
    setStatus: (value) => {
      setStatus(value)
      setPage(1)
    },
    page,
    setPage,
    isLoading,
    error,
    reload,
    retry: () => {
      setError(null)
      reload()
    },
  }
}
