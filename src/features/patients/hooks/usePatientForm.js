import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { applyApiErrors } from '@/utils/formErrors'
import { registerRules } from '@/features/auth/validation/authRules'
import { patientsService } from '../services/patientsService'

export const PATIENT_DEFAULTS = {
  fullName: '',
  identification: '',
  birthDate: '',
  phone: '',
  email: '',
  emergencyContact: '',
  acceptsDataConsent: false,
}

const FIELDS = Object.keys(PATIENT_DEFAULTS)

// Reglas del paciente: las mismas que el registro, sin contraseña, y correo opcional
const rules = {
  fullName: registerRules.fullName,
  identification: registerRules.identification,
  birthDate: registerRules.birthDate,
  phone: registerRules.phone,
  email: {
    maxLength: registerRules.email.maxLength,
    validate: (value) => !value?.trim() || registerRules.email.validate(value),
  },
  emergencyContact: registerRules.emergencyContact,
}

/**
 * Formulario de registro/edición de paciente (recepción). Misma forma que useRegisterForm.
 * `onSaved(patient)` se llama después de recibir la ficha persistida por el API.
 */
export function usePatientForm({ initialValues, onSaved } = {}) {
  const [formError, setFormError] = useState(null)
  const defaults = {
    fullName: initialValues?.fullName ?? '',
    identification: initialValues?.identification ?? '',
    birthDate: initialValues?.birthDate ?? '',
    phone: initialValues?.phone ?? '',
    email: initialValues?.email ?? '',
    emergencyContact: initialValues?.emergencyContact ?? '',
    acceptsDataConsent: Boolean(initialValues?.dataConsentAt),
  }
  const form = useForm({ defaultValues: defaults })

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null)
    try {
      const payload = {
        fullName: values.fullName.trim(),
        identification: values.identification.trim(),
        birthDate: values.birthDate || null,
        phone: values.phone.trim() || null,
        email: values.email.trim() || null,
        emergencyContact: values.emergencyContact.trim() || null,
        acceptsDataConsent: Boolean(values.acceptsDataConsent),
      }
      const saved = initialValues?.id
        ? await patientsService.update(initialValues.id, payload)
        : await patientsService.create(payload)
      onSaved?.(saved)
    } catch (error) {
      setFormError(applyApiErrors(error, form.setError, FIELDS))
    }
  })

  return {
    field: (name) => form.register(name, name === 'acceptsDataConsent'
      ? (initialValues?.id ? {} : registerRules.acceptsDataConsent) : rules[name]),
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    formError,
    onSubmit,
    reset: () => {
      setFormError(null)
      form.reset(defaults)
    },
  }
}
