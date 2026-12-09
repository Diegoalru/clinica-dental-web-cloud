// Reglas del formulario de usuario (React Hook Form). Repiten las del API: CreateStaffRequest.cs al crear y
// UpdateUserRequest.cs al editar. Si cambian allá, hay que cambiarlas aquí; el API siempre vuelve a validar.

import { ROLES } from '@/constants/roles'
import { registerRules } from '@/features/auth/validation/authRules'

const isDentist = (form) => form.role === ROLES.DENTIST

const account = {
  fullName: registerRules.fullName,
  email: registerRules.email,
  phone: registerRules.phone,
  role: { required: 'Seleccione un rol.' },
}

export const createUserRules = {
  ...account,
  password: registerRules.password,
  confirmPassword: registerRules.confirmPassword,
  licenseNumber: {
    validate: (value, form) =>
      !isDentist(form) || Boolean(value?.trim()) || 'El número de colegiado es obligatorio para un odontólogo.',
    maxLength: { value: 30, message: 'El número de colegiado no puede superar los 30 caracteres.' },
  },
  idSpecialty: {
    validate: (value, form) => !isDentist(form) || Boolean(value) || 'La especialidad es obligatoria para un odontólogo.',
  },
}

export const editUserRules = {
  ...account,
  // Opcional: `pattern` no se revisa si el campo está vacío
  newPassword: { pattern: registerRules.password.pattern },
  confirmPassword: {
    validate: (value, form) => {
      if (!form.newPassword) return true
      if (!value) return 'Confirme la nueva contraseña.'
      return value === form.newPassword || 'Las contraseñas no coinciden.'
    },
  },
}
