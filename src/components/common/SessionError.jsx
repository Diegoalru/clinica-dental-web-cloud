import Button from '@/components/ui/Button'
import EmptyState from '@/components/ui/EmptyState'
import { useAuth } from '@/hooks/useAuth'

/**
 * Hay una sesión guardada, pero el API no respondió al comprobarla (sin conexión, tiempo agotado o arrancando).
 * La sesión se conserva: al reintentar se sigue en la misma página.
 */
function SessionError() {
  const { retrySession, logout } = useAuth()

  return (
    <div role="alert">
      <EmptyState
        icon="alert-circle"
        title="No se pudo conectar con el servidor"
        description="Su sesión sigue abierta. El servicio puede tardar unos segundos en responder; intente de nuevo."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button icon="refresh" onClick={retrySession}>
              Reintentar
            </Button>
            <Button variant="secondary" onClick={logout}>
              Cerrar sesión
            </Button>
          </div>
        }
        className="py-20"
      />
    </div>
  )
}

export default SessionError
