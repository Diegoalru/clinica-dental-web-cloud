import { useState } from 'react'
import { ENTITY_STATUS } from '@/constants/appointmentStatus'
import { dentistsService } from '../services/dentistsService'

/**
 * Activar y desactivar la ficha de un odontólogo (PATCH /dentists/:id/status). Desactivar pide confirmación: si el
 * API la rechaza (409 por citas por atender), el mensaje queda en `error` sin cerrar el modal. Activar es directo;
 * si falla, avisa con `onError`.
 */
export function useDentistStatus({ dentist, onChanged, onError } = {}) {
  const [isConfirming, setIsConfirming] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState(null)

  const send = async (status, onFailure) => {
    setIsSaving(true)
    setError(null)
    try {
      const updated = await dentistsService.setStatus(dentist.id, status)
      setIsConfirming(false)
      onChanged?.(updated)
    } catch (failure) {
      onFailure(failure.message)
    } finally {
      setIsSaving(false)
    }
  }

  return {
    isConfirming,
    isSaving,
    error,
    askDeactivate: () => {
      setError(null)
      setIsConfirming(true)
    },
    cancel: () => {
      if (!isSaving) setIsConfirming(false)
    },
    confirmDeactivate: () => send(ENTITY_STATUS.INACTIVE, setError),
    activate: () => send(ENTITY_STATUS.ACTIVE, (message) => onError?.(message)),
  }
}
