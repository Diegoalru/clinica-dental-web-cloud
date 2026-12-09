import { useState } from 'react'
import { dentistsService } from '../services/dentistsService'

/**
 * Eliminar un bloqueo (DELETE /dentists/:id/blocks/:blockId), con confirmación porque se aplica al momento.
 * `target` es el bloqueo del modal; si falla, el mensaje queda en `error`. `onRemoved(id)` avisa al terminar.
 */
export function useBlockRemoval({ dentistId, onRemoved } = {}) {
  const [target, setTarget] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState(null)

  const confirm = async () => {
    setIsSaving(true)
    setError(null)
    try {
      await dentistsService.removeBlock(dentistId, target.id)
      setTarget(null)
      onRemoved?.(target.id)
    } catch (failure) {
      // 404: otra persona ya lo había eliminado
      if (failure.status === 404) {
        setTarget(null)
        onRemoved?.(target.id)
      } else {
        setError(failure.message)
      }
    } finally {
      setIsSaving(false)
    }
  }

  return {
    target,
    isSaving,
    error,
    ask: (block) => {
      setError(null)
      setTarget(block)
    },
    cancel: () => {
      if (!isSaving) setTarget(null)
    },
    confirm,
  }
}
