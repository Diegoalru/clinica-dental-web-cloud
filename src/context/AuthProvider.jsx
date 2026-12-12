import { useCallback, useEffect, useMemo, useState } from 'react'
import { setSessionExpiredHandler } from '@/api'
import { authService } from '@/features/auth/services/authService'
import { tokenStorage } from '@/utils/tokenStorage'
import { AuthContext } from './AuthContext'

/**
 * Mantiene la sesión de la aplicación.
 *
 * - Lo único que se guarda en el navegador es el token (tokenStorage).
 * - El usuario vive en memoria y se vuelve a pedir al API (GET /auth/me) cada vez que se carga la página,
 *   así el rol que se muestra siempre es el que el API reconoce.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // Mientras se comprueba el token guardado no se sabe si hay sesión; las rutas protegidas esperan
  const [isLoading, setIsLoading] = useState(() => Boolean(tokenStorage.get()))

  // true si hay token pero el API no pudo comprobarlo (sin red, tiempo agotado, 5xx): no es una sesión vencida
  const [sessionError, setSessionError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  // Al cargar la página, y en cada reintento: si hay token guardado, se recupera el usuario
  useEffect(() => {
    if (!tokenStorage.get()) return

    const controller = new AbortController()
    const { signal } = controller

    authService
      .me({ signal })
      .then((data) => {
        if (!signal.aborted) setUser(data)
      })
      .catch((failure) => {
        if (signal.aborted) return
        setUser(null)
        // Solo un 401 cierra la sesión, y de eso ya se encargó el interceptor de httpClient (borra el token y avisa).
        // Con cualquier otro fallo el token se conserva y las rutas ofrecen reintentar.
        setSessionError(!failure.isUnauthorized)
      })
      .finally(() => {
        if (!signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [attempt])

  const retrySession = useCallback(() => {
    setSessionError(false)
    setIsLoading(true)
    setAttempt((value) => value + 1)
  }, [])

  // Si el API rechaza el token en cualquier solicitud posterior, se cierra la sesión en la interfaz
  // y el login avisa que venció (sessionExpired)
  const [sessionExpired, setSessionExpired] = useState(false)
  useEffect(() => {
    setSessionExpiredHandler(() => {
      setUser(null)
      setSessionExpired(true)
    })
    return () => setSessionExpiredHandler(null)
  }, [])

  const startSession = useCallback((response) => {
    tokenStorage.set(response.accessToken)
    setUser(response.user)
    setSessionExpired(false)
    return response.user
  }, [])

  // Las tres funciones dejan pasar el ApiError: el formulario decide cómo mostrarlo
  const login = useCallback(
    async (credentials) => startSession(await authService.login(credentials)),
    [startSession],
  )

  const register = useCallback(
    async (form) => startSession(await authService.register(form)),
    [startSession],
  )

  const activatePatient = useCallback(
    async (form) => startSession(await authService.activatePatient(form)),
    [startSession],
  )

  // El API no guarda sesiones (JWT sin estado): cerrar sesión es olvidar el token
  const logout = useCallback(() => {
    tokenStorage.clear()
    setUser(null)
    setSessionError(false)
  }, [])

  // Vuelve a pedir el usuario, por ejemplo después de editar la propia cuenta. Si la sesión cambió mientras respondía,
  // no hace nada. Deja pasar el ApiError.
  const refreshUser = useCallback(async () => {
    const fresh = await authService.me()
    setUser((current) => (current?.id === fresh.id ? fresh : current))
  }, [])

  const hasRole = useCallback((...roles) => user !== null && roles.includes(user.role), [user])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      sessionError,
      retrySession,
      sessionExpired,
      login,
      register,
      activatePatient,
      logout,
      refreshUser,
      hasRole,
    }),
    [user, isLoading, sessionError, retrySession, sessionExpired, login, register, activatePatient, logout, refreshUser,
      hasRole],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
