import { useCallback, useState } from 'react'
import PageContainer from '@/components/common/PageContainer'
import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import LoadingState from '@/components/ui/LoadingState'
import PageHeader from '@/components/ui/PageHeader'
import SearchInput from '@/components/ui/SearchInput'
import StatusBadge from '@/components/ui/StatusBadge'
import { ROLES } from '@/constants/roles'
import { useSpecialties } from '@/features/services/hooks/useSpecialties'
import { servicesService } from '@/features/services/services/servicesService'
import UserFormModal from '@/features/users/components/UserFormModal'
import { useReloadableList } from '@/hooks/useReloadableList'
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges'
import { personInitial } from '@/utils/personName'
import ConfirmModal from '../components/ConfirmModal'
import DentistEditor from '../components/DentistEditor'
import { useDentistDetail } from '../hooks/useDentistDetail'
import { dentistsService } from '../services/dentistsService'
import { filterDentists, overallStatus } from '../utils/dentistMapper'

/** Odontólogos (administración): lista a la izquierda y editor del seleccionado a la derecha. */
function DentistsAdminPage() {
  const dentists = useReloadableList(dentistsService.listAll)
  const catalog = useReloadableList(servicesService.listAll)
  const specialties = useSpecialties()
  const [query, setQuery] = useState('')
  const [chosenId, setChosenId] = useState(null)
  const [isDirty, setIsDirty] = useState(false)
  // Odontólogo que se quiso abrir con cambios sin guardar en el actual
  const [pendingId, setPendingId] = useState(null)
  // Bloqueado cuando se quiso ir a otra página con cambios sin guardar
  const blocker = useUnsavedChanges(isDirty)
  const isLeaving = blocker.state === 'blocked'
  const [newOpen, setNewOpen] = useState(false)
  const [notice, setNotice] = useState(null)

  // Sin elegir ninguno se abre el primero
  const selectedId = chosenId ?? dentists.items[0]?.id ?? null
  const detail = useDentistDetail(selectedId)
  const visible = filterDentists(dentists.items, query)

  // Estables: Modal vuelve a tomar el foco si cambia onClose, y una recarga de la lista lo quitaría del campo
  const closeNew = useCallback(() => setNewOpen(false), [])
  const keepEditing = useCallback(() => {
    setPendingId(null)
    if (blocker.state === 'blocked') blocker.reset()
  }, [blocker])

  const open = (id) => {
    if (id === selectedId) return
    if (isDirty) {
      setPendingId(id)
      return
    }
    setNotice(null)
    setChosenId(id)
  }

  const discardChanges = () => {
    if (isLeaving) {
      blocker.proceed()
      return
    }
    setNotice(null)
    setChosenId(pendingId)
    setPendingId(null)
  }

  const onCreated = ({ saved }) => {
    closeNew()
    dentists.reload()
    setQuery('')
    if (isDirty) {
      setNotice({ tone: 'success', text: `Odontólogo ${saved.fullName} creado. Ábralo en la lista para asignarle servicios y horario.` })
    } else {
      setNotice({ tone: 'success', text: `Odontólogo ${saved.fullName} creado. Asígnele servicios y horario para que se pueda reservar.` })
      setChosenId(saved.dentistId)
    }
  }

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Administración"
        title="Odontólogos"
        description="Perfil profesional, servicios habilitados, horario semanal y bloqueos."
        actions={
          <Button icon="plus" onClick={() => setNewOpen(true)}>
            Nuevo odontólogo
          </Button>
        }
      />

      {notice && (
        <Alert tone={notice.tone} onClose={() => setNotice(null)}>
          {notice.text}
        </Alert>
      )}
      {dentists.error && (
        <Alert tone="error" title="No se pudieron cargar los odontólogos">
          {dentists.error}{' '}
          <Button variant="link" onClick={dentists.retry}>
            Reintentar
          </Button>
        </Alert>
      )}

      {dentists.isLoading && dentists.items.length === 0 ? (
        <LoadingState label="Cargando odontólogos…" />
      ) : dentists.items.length === 0 ? (
        !dentists.error && (
          <Card>
            <p className="text-sm text-slate-500">Todavía no hay odontólogos. Cree el primero con «Nuevo odontólogo».</p>
          </Card>
        )
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <Card padding={false} className="self-start">
            <div className="border-b border-slate-100 p-3">
              <SearchInput value={query} onChange={setQuery} placeholder="Buscar odontólogo" />
            </div>
            <ul className="divide-y divide-slate-100">
              {visible.map((dentist) => {
                const active = dentist.id === selectedId
                return (
                  <li key={dentist.id}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => open(dentist.id)}
                      className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                        active ? 'bg-brand-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${active ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}`}
                      >
                        {personInitial(dentist.fullName)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-slate-900">{dentist.fullName}</span>
                        <span className="block truncate text-xs text-slate-500">
                          {dentist.specialty} · {dentist.licenseNumber}
                        </span>
                      </span>
                      <StatusBadge status={overallStatus(dentist)} size="xs" dot={false} />
                    </button>
                  </li>
                )
              })}
              {visible.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-500">Sin resultados.</li>}
            </ul>
          </Card>

          {detail.dentist ? (
            <DentistEditor
              key={detail.dentist.id}
              dentist={detail.dentist}
              specialties={specialties}
              catalog={catalog}
              onUpdate={(change) => detail.update(detail.dentist.id, change)}
              onRefreshAppointments={detail.refreshAppointments}
              onListChanged={dentists.reload}
              onNotice={setNotice}
              onDirtyChange={setIsDirty}
            />
          ) : (
            <Card className="self-start">
              {detail.error ? (
                <Alert tone="error" title="No se pudo cargar el odontólogo">
                  {detail.error}{' '}
                  <Button variant="link" onClick={detail.retry}>
                    Reintentar
                  </Button>
                </Alert>
              ) : (
                <LoadingState label="Cargando odontólogo…" />
              )}
            </Card>
          )}
        </div>
      )}

      {newOpen && <UserFormModal fixedRole={ROLES.DENTIST} onClose={closeNew} onSaved={onCreated} />}

      <ConfirmModal
        open={isLeaving || pendingId !== null}
        title="Hay cambios sin guardar"
        confirmLabel="Descartar cambios"
        cancelLabel="Seguir editando"
        onCancel={keepEditing}
        onConfirm={discardChanges}
      >
        <p>
          {isLeaving ? 'Si sale de esta página' : 'Si abre otro odontólogo'}, se pierden los cambios de{' '}
          {detail.dentist?.fullName}.
        </p>
      </ConfirmModal>
    </PageContainer>
  )
}

export default DentistsAdminPage
