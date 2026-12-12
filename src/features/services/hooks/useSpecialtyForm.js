import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { applyApiErrors } from '@/utils/formErrors'
import { servicesService } from '../services/servicesService'
import { EMPTY_SPECIALTY_FORM, toSpecialtyBody } from '../utils/serviceMapper'
import { specialtyRules } from '../validation/serviceRules'

const FIELDS = Object.keys(EMPTY_SPECIALTY_FORM)

/** Formulario para crear una especialidad (POST /specialties). `onSaved(especialidad)` recibe la respuesta del API. */
export function useSpecialtyForm({ onSaved } = {}) {
  const [formError, setFormError] = useState(null)
  const form = useForm({ defaultValues: { ...EMPTY_SPECIALTY_FORM } })

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null)
    try {
      onSaved?.(await servicesService.createSpecialty(toSpecialtyBody(values)))
    } catch (error) {
      setFormError(applyApiErrors(error, form.setError, FIELDS))
    }
  })

  return {
    field: (name) => form.register(name, specialtyRules[name]),
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    formError,
    onSubmit,
  }
}
