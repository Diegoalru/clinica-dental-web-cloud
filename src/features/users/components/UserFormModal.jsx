import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import FormField from '@/components/ui/FormField'
import Modal from '@/components/ui/Modal'
import Select from '@/components/ui/Select'
import { ROLE_LABELS, ROLES } from '@/constants/roles'
import { useUserForm } from '../hooks/useUserForm'

const PASSWORD_HINT = 'Entre 8 y 72 caracteres, con al menos una letra y un número.'

/**
 * Modal para crear una cuenta del personal (con contraseña inicial) o editar una cuenta existente.
 * Con `fixedRole` solo crea cuentas de ese rol: no lo pregunta. Hoy lo usa Odontólogos, con DENTIST.
 * Se monta solo mientras está abierto, así cada apertura empieza con el formulario limpio.
 */
function UserFormModal({ user = null, fixedRole = null, currentUserId, onClose, onSaved }) {
  const { editing, field, errors, isSubmitting, formError, onSubmit, role, roleField, specialties } = useUserForm({
    user,
    fixedRole,
    currentUserId,
    onSaved,
  })
  const creatingDentist = !editing && role === ROLES.DENTIST
  const noun = fixedRole ? ROLE_LABELS[fixedRole].toLowerCase() : 'usuario'

  return (
    <Modal
      open
      onClose={onClose}
      title={`${editing ? 'Editar' : 'Nuevo'} ${noun}`}
      description={
        editing
          ? 'Datos de acceso de la cuenta. Un rol por usuario.'
          : 'La persona inicia sesión con este correo y la contraseña que defina aquí. Compártala por un canal seguro.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="user-form" loading={isSubmitting}>
            {editing ? 'Guardar' : `Crear ${noun}`}
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <Alert tone="error">{formError}</Alert>}
        <FormField label="Nombre completo *" autoComplete="off" error={errors.fullName?.message} {...field('fullName')} />
        <FormField label="Correo electrónico *" type="email" autoComplete="off" error={errors.email?.message} {...field('email')} />
        <FormField label="Teléfono" type="tel" autoComplete="off" error={errors.phone?.message} {...field('phone')} />

        {fixedRole ? null : roleField.locked ? (
          // Sin registrar en el formulario: el rol no cambia y se reenvía el actual
          <Select label="Rol" options={roleField.options} defaultValue={user.role} hint={roleField.hint} disabled />
        ) : (
          <Select
            label="Rol *"
            placeholder={editing ? undefined : 'Seleccione un rol'}
            options={roleField.options}
            hint={roleField.hint}
            error={errors.role?.message}
            {...field('role')}
          />
        )}

        {creatingDentist && (
          <>
            {specialties.error && (
              <Alert tone="error" title="No se pudieron cargar las especialidades">
                {specialties.error}{' '}
                <Button variant="link" onClick={specialties.retry}>
                  Reintentar
                </Button>
              </Alert>
            )}
            <Select
              label="Especialidad *"
              placeholder={specialties.isLoading ? 'Cargando especialidades…' : 'Seleccione una especialidad'}
              options={specialties.options}
              disabled={specialties.isLoading}
              error={errors.idSpecialty?.message}
              {...field('idSpecialty')}
            />
            <FormField
              label="Número de colegiado *"
              autoComplete="off"
              error={errors.licenseNumber?.message}
              {...field('licenseNumber')}
            />
            {!fixedRole && (
              <Alert tone="info">El horario y los servicios del odontólogo se configuran después en Odontólogos.</Alert>
            )}
          </>
        )}

        {editing ? (
          <>
            <FormField
              label="Nueva contraseña"
              type="password"
              autoComplete="new-password"
              hint={`Déjela vacía para conservar la actual. ${PASSWORD_HINT}`}
              error={errors.newPassword?.message}
              {...field('newPassword')}
            />
            <FormField
              label="Confirmar nueva contraseña"
              type="password"
              autoComplete="new-password"
              error={errors.confirmPassword?.message}
              {...field('confirmPassword')}
            />
          </>
        ) : (
          <>
            <FormField
              label="Contraseña inicial *"
              type="password"
              autoComplete="new-password"
              hint={PASSWORD_HINT}
              error={errors.password?.message}
              {...field('password')}
            />
            <FormField
              label="Confirmar contraseña *"
              type="password"
              autoComplete="new-password"
              error={errors.confirmPassword?.message}
              {...field('confirmPassword')}
            />
          </>
        )}
      </form>
    </Modal>
  )
}

export default UserFormModal
