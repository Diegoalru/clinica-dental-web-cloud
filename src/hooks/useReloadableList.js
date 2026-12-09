import { useEffect, useState } from 'react'

/**
 * Lista del API que se puede recargar. `load(config)` debe ser siempre la misma función (por ejemplo, un método de
 * un servicio) y devolver un arreglo. Al recargar se conservan los datos anteriores hasta que llega la respuesta.
 */
export function useReloadableList(load) {
  const [items, setItems] = useState([])
  const [error, setError] = useState(null)
  const [version, setVersion] = useState(0)
  // Está cargando mientras la última respuesta (o error) no sea de la versión actual
  const [settledVersion, setSettledVersion] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    load({ signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return
        setItems(data)
        setError(null)
        setSettledVersion(version)
      })
      .catch((failure) => {
        if (controller.signal.aborted) return
        setError(failure.message)
        setSettledVersion(version)
      })
    return () => controller.abort()
  }, [load, version])

  const reload = () => setVersion((value) => value + 1)

  return {
    items,
    isLoading: settledVersion !== version,
    error,
    reload,
    retry: () => {
      setError(null)
      reload()
    },
  }
}
