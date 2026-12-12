import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { ROLES } from '@/constants/roles'
import { useSpecialties } from '@/features/services/hooks/useSpecialties'
import { applyApiErrors } from '@/utils/formErrors'
import { usersService } from '../services/usersService'
import {
  EMPTY_USER_FORM,
  roleFieldFor,
  toCreateStaffBody,
  toUpdateUserBody,
  toUserFormValues,
} from '../utils/userMapper'
import { createUserRules, editUserRules } from '../validation/userRules'

const FIELDS = Object.keys(EMPTY_USER_FORM)

/**
 * Formulario de usuario (administración). Sin `user` crea una cuenta del personal (POST /auth/staff, con
 * contraseña inicial); con `user` la edita (PUT /users/:id, con contraseña nueva opcional).
 * Los 400 quedan en cada campo; los 409 (correo o colegiado duplicado, rol que no se puede cambiar) arriba.
 * `fixedRole` crea siempre cuentas de ese rol, sin preguntarlo (por ejemplo, desde Odontólogos).
 * `onSaved({ saved, created, roleChanged })` recibe la respuesta del API.
 */
export function useUserForm({ user = null, fixedRole = null, currentUserId, onSaved } = {}) {
  const editing = Boolean(user)
  const [formError, setFormError] = useState(null)
  const form = useForm({
    defaultValues: fixedRole ? { ...toUserFormValues(user), role: fixedRole } : toUserFormValues(user),
  })
  const role = useWatch({ control: form.control, name: 'role' })
  const roleField = roleFieldFor(user, currentUserId)
  const specialties = useSpecialties(!editing && role === ROLES.DENTIST)
  const rules = editing ? editUserRules : createUserRules

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null)
    try {
      const saved = editing
        ? await usersService.update(user.id, toUpdateUserBody(values, user, roleField.locked))
        : await usersService.create(toCreateStaffBody(values))
      onSaved?.({ saved, created: !editing, roleChanged: editing && saved.role !== user.role })
    } catch (error) {
      setFormError(applyApiErrors(error, form.setError, FIELDS))
    }
  })

  return {
    editing,
    field: (name) => form.register(name, rules[name]),
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    formError,
    onSubmit,
    role,
    roleField,
    specialties,
  }
}
