// Filtros de la lista de usuarios (GET /users), valores del formulario y cuerpos de POST /auth/staff y
// PUT /users/:id, más qué acciones tiene cada fila. Las reglas repiten las del API (UserAccountRules.cs).
// Las extensiones .js en los imports permiten probar este archivo con `node --test`.
import { ENTITY_STATUS } from '../../../constants/appointmentStatus.js'
import { ROLE_LABELS, ROLES } from '../../../constants/roles.js'

export const USER_PAGE_SIZE = 20

/** Largo máximo de la búsqueda que acepta el API. */
export const SEARCH_MAX_LENGTH = 100

/** Valor de los filtros de rol y estado que no filtra. */
export const ALL = 'ALL'

/** Roles que se pueden crear desde Usuarios: POST /auth/staff no acepta PATIENT. */
export const CREATABLE_ROLES = Object.freeze([ROLES.ADMIN, ROLES.RECEPTIONIST, ROLES.DENTIST])

/** Los únicos roles que se intercambian al editar: DENTIST y PATIENT tienen un perfil propio. */
export const INTERCHANGEABLE_ROLES = Object.freeze([ROLES.ADMIN, ROLES.RECEPTIONIST])

export const ROLE_FILTER_TABS = Object.freeze([
  { value: ALL, label: 'Todos' },
  ...Object.values(ROLES).map((role) => ({ value: role, label: ROLE_LABELS[role] })),
])

export const STATUS_FILTER_OPTIONS = Object.freeze([
  { value: ALL, label: 'Todos los estados' },
  { value: ENTITY_STATUS.ACTIVE, label: 'Activos' },
  { value: ENTITY_STATUS.INACTIVE, label: 'Inactivos' },
])

/** Campos del formulario de usuario. Crear usa password; editar, newPassword. */
export const EMPTY_USER_FORM = Object.freeze({
  fullName: '',
  email: '',
  phone: '',
  role: '',
  password: '',
  newPassword: '',
  confirmPassword: '',
  licenseNumber: '',
  idSpecialty: '',
})

const trimmed = (value) => (typeof value === 'string' ? value.trim() : value)
const emptyToNull = (value) => trimmed(value) || null
const filterValue = (value) => (!value || value === ALL ? undefined : value)
const roleOption = (role) => ({ value: role, label: ROLE_LABELS[role] })

/** Query de GET /users. Los filtros vacíos o en "Todos" no se envían. */
export function toUserListParams({ search, role, status, page }) {
  return {
    search: trimmed(search) || undefined,
    role: filterValue(role),
    status: filterValue(status),
    page,
    pageSize: USER_PAGE_SIZE,
  }
}

/** Última página que existe para ese total (al menos 1). */
export function lastPage(total, pageSize = USER_PAGE_SIZE) {
  return Math.max(1, Math.ceil(total / pageSize))
}

/** Valores iniciales del formulario: vacío para crear, los datos de la cuenta para editar. */
export function toUserFormValues(user) {
  if (!user) return { ...EMPTY_USER_FORM }
  return { ...EMPTY_USER_FORM, fullName: user.fullName, email: user.email, phone: user.phone ?? '', role: user.role }
}

/** Cuerpo de POST /auth/staff. La especialidad y el colegiado solo van para un odontólogo. */
export function toCreateStaffBody(values) {
  const isDentist = values.role === ROLES.DENTIST
  return {
    fullName: trimmed(values.fullName),
    email: trimmed(values.email),
    phone: emptyToNull(values.phone),
    password: values.password,
    role: values.role,
    licenseNumber: isDentist ? emptyToNull(values.licenseNumber) : null,
    idSpecialty: isDentist && values.idSpecialty ? Number(values.idSpecialty) : null,
  }
}

/**
 * Cuerpo de PUT /users/:id. Con el rol bloqueado se reenvía el actual. La contraseña no se recorta
 * (igual que el API) y vacía significa "conservar la actual".
 */
export function toUpdateUserBody(values, user, roleLocked) {
  return {
    fullName: trimmed(values.fullName),
    email: trimmed(values.email),
    phone: emptyToNull(values.phone),
    role: roleLocked || !values.role ? user.role : values.role,
    newPassword: values.newPassword || null,
  }
}

/**
 * Opciones del campo de rol. Al crear: los tres roles del personal. Al editar: solo administrador y
 * recepcionista se intercambian; el propio rol y los de odontólogo y paciente quedan bloqueados.
 */
export function roleFieldFor(user, currentUserId) {
  if (!user) {
    return { options: CREATABLE_ROLES.map(roleOption), locked: false, hint: null }
  }
  if (user.id === currentUserId) {
    return { options: [roleOption(user.role)], locked: true, hint: 'No puede cambiar su propio rol.' }
  }
  if (!INTERCHANGEABLE_ROLES.includes(user.role)) {
    return {
      options: [roleOption(user.role)],
      locked: true,
      hint: `El rol de ${ROLE_LABELS[user.role].toLowerCase()} no se puede cambiar.`,
    }
  }
  return {
    options: INTERCHANGEABLE_ROLES.map(roleOption),
    locked: false,
    hint: 'Al cambiar el rol se cierra la sesión que tenga abierta la persona.',
  }
}

/** Acciones de una fila: los pacientes no se editan aquí y nadie se desactiva a sí mismo. */
export function rowActionsFor(user, currentUserId) {
  const isSelf = user.id === currentUserId
  return {
    isSelf,
    canEdit: user.role !== ROLES.PATIENT,
    canDeactivate: user.status === ENTITY_STATUS.ACTIVE && !isSelf,
    canActivate: user.status === ENTITY_STATUS.INACTIVE && !isSelf,
  }
}

/** Texto de la confirmación para desactivar una cuenta, según el rol. */
export function describeDeactivation(user) {
  const consequences = {
    [ROLES.DENTIST]:
      'Dejará de aparecer para agendar citas. Si tiene citas por atender, primero hay que reprogramarlas o cancelarlas.',
    [ROLES.PATIENT]: 'Su ficha y sus citas no cambian; recepción puede seguir atendiéndolo.',
  }
  return [
    `${user.fullName} no podrá iniciar sesión.`,
    consequences[user.role],
    'Si tiene una sesión abierta, se cerrará.',
  ]
    .filter(Boolean)
    .join(' ')
}
