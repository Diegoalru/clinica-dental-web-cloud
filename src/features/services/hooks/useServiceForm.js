import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { applyApiErrors } from '@/utils/formErrors'
import { servicesService } from '../services/servicesService'
import { describeDeactivation, EMPTY_SERVICE_FORM, toServiceBody, toServiceFormValues } from '../utils/serviceMapper'
import { serviceRules } from '../validation/serviceRules'

const FIELDS = Object.keys(EMPTY_SERVICE_FORM)

/**
 * Formulario de servicio (administración). Sin `service` lo crea (POST /services); con `service` lo edita
 * (PUT /services/:id). Los 400 quedan en cada campo; el 409 por nombre repetido, arriba.
 * `deactivationWarning` es el aviso al desactivar un servicio con citas por atender, o null.
 * `onSaved({ saved, created })` recibe la respuesta del API.
 */
export function useServiceForm({ service = null, onSaved } = {}) {
  const editing = Boolean(service)
  const [formError, setFormError] = useState(null)
  const form = useForm({ defaultValues: toServiceFormValues(service) })
  const status = useWatch({ control: form.control, name: 'status' })

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null)
    try {
      const body = toServiceBody(values)
      const saved = editing ? await servicesService.update(service.id, body) : await servicesService.create(body)
      onSaved?.({ saved, created: !editing })
    } catch (error) {
      setFormError(applyApiErrors(error, form.setError, FIELDS))
    }
  })

  return {
    editing,
    field: (name) => form.register(name, serviceRules[name]),
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    formError,
    onSubmit,
    deactivationWarning: describeDeactivation(service, status),
  }
}
