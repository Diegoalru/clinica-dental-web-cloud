import { useEffect } from 'react'
import { useBlocker } from 'react-router'

/**
 * Evita perder cambios sin guardar al salir de la página (menú, botón atrás, recargar o cerrar la pestaña).
 *
 * Devuelve el blocker de React Router: con `state === 'blocked'` hay que preguntar y llamar a `proceed()` (salir) o
 * `reset()` (quedarse). Al recargar o cerrar, la confirmación es la del navegador y su texto no se puede cambiar.
 * Cerrar sesión no pregunta: la página se desmonta antes de navegar al login.
 */
export function useUnsavedChanges(isDirty) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => isDirty && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (!isDirty) return undefined
    const confirmUnload = (event) => event.preventDefault()
    window.addEventListener('beforeunload', confirmUnload)
    return () => window.removeEventListener('beforeunload', confirmUnload)
  }, [isDirty])

  return blocker
}
