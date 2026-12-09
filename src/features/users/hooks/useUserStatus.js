import { useCallback, useState } from 'react'
import { ENTITY_STATUS } from '@/constants/appointmentStatus'
import { usersService } from '../services/usersService'

/**
 * Activar y desactivar cuentas (PATCH /users/:id/status). Desactivar pide confirmación: `target` es la cuenta
 * del modal y, si el API la rechaza (409), el mensaje queda en `error` sin cerrar el modal.
 * Activar es directo; si falla, avisa con `onError`.
 */
export function useUserStatus({ onChanged, onError } = {}) {
  const [target, setTarget] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState(null)
  const [activatingId, setActivatingId] = useState(null)

  const askDeactivate = (user) => {
    setError(null)
    setTarget(user)
  }

  // Estable: Modal vuelve a tomar el foco si cambia onClose
  const cancel = useCallback(() => {
    if (isSaving) return
    setTarget(null)
    setError(null)
  }, [isSaving])

  const confirmDeactivate = async () => {
    if (!target) return
    setIsSaving(true)
    setError(null)
    try {
      const updated = await usersService.setStatus(target.id, ENTITY_STATUS.INACTIVE)
      setTarget(null)
      onChanged?.(updated)
    } catch (failure) {
      setError(failure.message)
    } finally {
      setIsSaving(false)
    }
  }

  const activate = async (user) => {
    setActivatingId(user.id)
    try {
      const updated = await usersService.setStatus(user.id, ENTITY_STATUS.ACTIVE)
      onChanged?.(updated)
    } catch (failure) {
      onError?.(failure.message)
    } finally {
      setActivatingId(null)
    }
  }

  return { target, isSaving, error, activatingId, askDeactivate, cancel, confirmDeactivate, activate }
}
