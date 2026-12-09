import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { applyApiErrors } from '@/utils/formErrors'
import { dentistsService } from '../services/dentistsService'
import { EMPTY_BLOCK_FORM, toBlockBody } from '../utils/dentistMapper'
import { blockRules } from '../validation/dentistRules'

const FIELDS = Object.keys(EMPTY_BLOCK_FORM)

/**
 * Formulario de bloqueo (POST /dentists/:id/blocks). Si choca con citas (409), `conflicts` trae las citas que hay
 * que reprogramar o cancelar antes de intentarlo de nuevo. `onSaved(bloqueo)` recibe la respuesta del API.
 */
export function useBlockForm({ dentistId, onSaved } = {}) {
  const [formError, setFormError] = useState(null)
  const [conflicts, setConflicts] = useState([])
  const form = useForm({ defaultValues: { ...EMPTY_BLOCK_FORM } })

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null)
    setConflicts([])
    try {
      onSaved?.(await dentistsService.addBlock(dentistId, toBlockBody(values)))
    } catch (error) {
      setFormError(applyApiErrors(error, form.setError, FIELDS))
      setConflicts(error.data?.appointments ?? [])
    }
  })

  return {
    field: (name) => form.register(name, blockRules[name]),
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    formError,
    conflicts,
    onSubmit,
  }
}
