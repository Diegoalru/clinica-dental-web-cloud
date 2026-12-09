import { useCallback, useState } from 'react'
import PageContainer from '@/components/common/PageContainer'
import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import LoadingState from '@/components/ui/LoadingState'
import PageHeader from '@/components/ui/PageHeader'
import Pagination from '@/components/ui/Pagination'
import SearchInput from '@/components/ui/SearchInput'
import Select from '@/components/ui/Select'
import StatusBadge from '@/components/ui/StatusBadge'
import Table, { Td, Th } from '@/components/ui/Table'
import Tabs from '@/components/ui/Tabs'
import { ENTITY_STATUS } from '@/constants/appointmentStatus'
import { ROLE_TONES } from '@/constants/navigation'
import { ROLE_LABELS, ROLES } from '@/constants/roles'
import { useAuth } from '@/hooks/useAuth'
import { maskEmail } from '@/utils/privacy'
import UserFormModal from '../components/UserFormModal'
import UserStatusModal from '../components/UserStatusModal'
import { useUserStatus } from '../hooks/useUserStatus'
import { useUsersList } from '../hooks/useUsersList'
import {
  ROLE_FILTER_TABS,
  rowActionsFor,
  SEARCH_MAX_LENGTH,
  STATUS_FILTER_OPTIONS,
  USER_PAGE_SIZE,
} from '../utils/userMapper'

/** Usuarios (administración): cuentas de acceso con búsqueda, filtros, alta del personal, edición y estado. */
function UsersPage() {
  const { user: me, refreshUser } = useAuth()
  const list = useUsersList()
  // null: cerrado; { user: null }: nuevo; { user }: editar
  const [modal, setModal] = useState(null)
  const [notice, setNotice] = useState(null)
  // Estable: Modal vuelve a tomar el foco si cambia onClose
  const closeModal = useCallback(() => setModal(null), [])

  const status = useUserStatus({
    onChanged: (updated) => {
      const action = updated.status === ENTITY_STATUS.ACTIVE ? 'activada' : 'desactivada'
      setNotice({ tone: 'success', text: `Cuenta de ${updated.fullName} ${action}.` })
      list.reload()
    },
    onError: (message) => setNotice({ tone: 'error', text: message }),
  })

  const onSaved = ({ saved, created, roleChanged }) => {
    closeModal()
    const parts = [created ? `Usuario ${saved.fullName} creado.` : `Usuario ${saved.fullName} actualizado.`]
    if (created && saved.role === ROLES.DENTIST) parts.push('Configure su horario y servicios en Odontólogos.')
    if (roleChanged) parts.push('Si tenía una sesión abierta, debe iniciar sesión de nuevo.')
    setNotice({ tone: 'success', text: parts.join(' ') })
    list.reload()
    // El encabezado muestra el nombre propio. Si esto falla, la cuenta ya se guardó: se verá al recargar la página
    if (saved.id === me?.id) refreshUser().catch(() => {})
  }

  const firstLoad = list.isLoading && list.users.length === 0

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Administración"
        title="Usuarios"
        description="Cuentas de acceso y rol de cada persona."
        actions={
          <Button icon="plus" onClick={() => setModal({ user: null })}>
            Nuevo usuario
          </Button>
        }
      />

      {notice && (
        <Alert tone={notice.tone} onClose={() => setNotice(null)}>
          {notice.text}
        </Alert>
      )}
      {list.error && (
        <Alert tone="error" title="No se pudieron cargar los usuarios">
          {list.error}{' '}
          <Button variant="link" onClick={list.retry}>
            Reintentar
          </Button>
        </Alert>
      )}

      <Card padding={false}>
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-4 py-3">
          <SearchInput
            value={list.search}
            onChange={list.setSearch}
            placeholder="Buscar por nombre o correo"
            maxLength={SEARCH_MAX_LENGTH}
            className="w-full sm:w-72"
          />
          <Select
            aria-label="Filtrar por estado"
            options={STATUS_FILTER_OPTIONS}
            value={list.status}
            onChange={(event) => list.setStatus(event.target.value)}
            className="w-full sm:w-48"
          />
          <Tabs
            variant="pills"
            items={ROLE_FILTER_TABS}
            value={list.role}
            onChange={list.setRole}
            label="Filtrar por rol"
            className="lg:ml-auto"
          />
        </div>

        {firstLoad ? (
          <LoadingState label="Cargando usuarios…" />
        ) : list.users.length === 0 ? (
          !list.error && <EmptyState icon="users" title="Sin usuarios" description="No hay usuarios con ese filtro." />
        ) : (
          <div aria-busy={list.isLoading ? 'true' : undefined} className={list.isLoading ? 'opacity-60' : undefined}>
            <Table>
              <thead>
                <tr>
                  <Th>Nombre</Th>
                  <Th>Correo</Th>
                  <Th>Rol</Th>
                  <Th>Estado</Th>
                  <Th align="right">Acciones</Th>
                </tr>
              </thead>
              <tbody>
                {list.users.map((user) => {
                  const actions = rowActionsFor(user, me?.id)
                  return (
                    <tr key={user.id} className="hover:bg-slate-50">
                      <Td className="font-medium text-slate-900">
                        {user.fullName}
                        {actions.isSelf && (
                          <StatusBadge tone="sky" dot={false} size="xs" className="ml-2">
                            Usted
                          </StatusBadge>
                        )}
                      </Td>
                      <Td>{maskEmail(user.email)}</Td>
                      <Td>
                        <StatusBadge tone={ROLE_TONES[user.role]} dot={false}>
                          {ROLE_LABELS[user.role]}
                        </StatusBadge>
                      </Td>
                      <Td>
                        <StatusBadge status={user.status} />
                      </Td>
                      <Td align="right">
                        <div className="flex justify-end gap-1">
                          {actions.canEdit && (
                            <Button variant="ghost" size="sm" icon="edit" onClick={() => setModal({ user })}>
                              Editar
                            </Button>
                          )}
                          {actions.canDeactivate && (
                            <Button variant="danger-outline" size="sm" onClick={() => status.askDeactivate(user)}>
                              Desactivar
                            </Button>
                          )}
                          {actions.canActivate && (
                            <Button
                              variant="secondary"
                              size="sm"
                              loading={status.activatingId === user.id}
                              onClick={() => status.activate(user)}
                            >
                              Activar
                            </Button>
                          )}
                        </div>
                      </Td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
            <Pagination
              page={list.page}
              pageSize={USER_PAGE_SIZE}
              total={list.totalCount}
              onChange={list.setPage}
              className="border-t border-slate-100 px-4 py-3"
            />
          </div>
        )}
      </Card>

      {modal && (
        <UserFormModal
          key={modal.user?.id ?? 'new'}
          user={modal.user}
          currentUserId={me?.id}
          onClose={closeModal}
          onSaved={onSaved}
        />
      )}

      <UserStatusModal
        user={status.target}
        isSaving={status.isSaving}
        error={status.error}
        onCancel={status.cancel}
        onConfirm={status.confirmDeactivate}
      />
    </PageContainer>
  )
}

export default UsersPage
