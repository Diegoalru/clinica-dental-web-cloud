import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import FormField from '@/components/ui/FormField'
import Select from '@/components/ui/Select'
import StatusBadge from '@/components/ui/StatusBadge'
import Tabs from '@/components/ui/Tabs'
import { ENTITY_STATUS } from '@/constants/appointmentStatus'
import { ROUTES } from '@/constants/routes'
import { formatDateTimeShort } from '@/utils/dateLabels'
import { maskEmail } from '@/utils/privacy'
import { useBlockRemoval } from '../hooks/useBlockRemoval'
import { useDentistEditor } from '../hooks/useDentistEditor'
import { useDentistStatus } from '../hooks/useDentistStatus'
import { describeMissingSetup, describeOutsideSchedule, insertBlock, SECTION } from '../utils/dentistMapper'
import AppointmentsToReschedule from './AppointmentsToReschedule'
import BlockFormModal from './BlockFormModal'
import BlocksTable from './BlocksTable'
import ConfirmModal from './ConfirmModal'
import ServicesChecklist from './ServicesChecklist'
import WeeklyScheduleTable from './WeeklyScheduleTable'

const TABS = [
  { value: 'profile', label: 'Perfil' },
  { value: 'services', label: 'Servicios y horario' },
  { value: 'blocks', label: 'Bloqueos' },
]

const TAB_OF_SECTION = {
  [SECTION.PROFILE]: 'profile',
  [SECTION.SERVICES]: 'services',
  [SECTION.SCHEDULES]: 'services',
}

/**
 * Panel derecho de "Odontólogos": perfil, servicios, horario, bloqueos y estado del odontólogo elegido.
 * `onUpdate(cambio)` actualiza la ficha guardada (ver useDentistDetail), `onListChanged` avisa que la lista quedó
 * vieja, `onRefreshAppointments()` vuelve a pedir las citas fuera del horario, `onNotice({ tone, text })` muestra un
 * aviso en la página y `onDirtyChange` dice si hay cambios sin guardar.
 * Se monta con `key={dentist.id}`: cada odontólogo empieza con su propio borrador.
 */
function DentistEditor({
  dentist,
  specialties,
  catalog,
  onUpdate,
  onRefreshAppointments,
  onListChanged,
  onNotice,
  onDirtyChange,
}) {
  const [tab, setTab] = useState('profile')
  const [blockOpen, setBlockOpen] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const editor = useDentistEditor({
    dentist,
    // La lista muestra datos del perfil. Se recarga al guardarlo y no al final: si otra sección falla, el perfil ya cambió
    onUpdated: (updated, section) => {
      onUpdate(updated)
      if (section === SECTION.PROFILE) onListChanged()
    },
    onSaved: () => onNotice({ tone: 'success', text: `Cambios de ${dentist.fullName} guardados.` }),
  })
  const status = useDentistStatus({
    dentist,
    onChanged: (updated) => {
      onUpdate(updated)
      onListChanged()
      const action = updated.status === ENTITY_STATUS.ACTIVE ? 'activado' : 'desactivado'
      onNotice({ tone: 'success', text: `Odontólogo ${action}: ${updated.fullName}.` })
    },
    onError: (message) => onNotice({ tone: 'error', text: message }),
  })
  const removal = useBlockRemoval({
    dentistId: dentist.id,
    onRemoved: (blockId) =>
      onUpdate((current) => ({ ...current, blocks: current.blocks.filter((block) => block.id !== blockId) })),
  })

  const { isDirty } = editor
  useEffect(() => {
    onDirtyChange(isDirty)
    return () => onDirtyChange(false)
  }, [isDirty, onDirtyChange])

  // Estable: Modal vuelve a tomar el foco si cambia onClose
  const closeBlockModal = useCallback(() => setBlockOpen(false), [])

  const save = async () => {
    const problem = await editor.save()
    if (problem) setTab(TAB_OF_SECTION[problem])
  }

  const refreshAppointments = async () => {
    setIsRefreshing(true)
    try {
      await onRefreshAppointments()
    } catch (failure) {
      onNotice({ tone: 'error', text: failure.message })
    } finally {
      setIsRefreshing(false)
    }
  }

  const isActive = dentist.status === ENTITY_STATUS.ACTIVE
  const accountInactive = dentist.accountStatus === ENTITY_STATUS.INACTIVE
  const missingSetup = describeMissingSetup(dentist)
  const outside = dentist.appointmentsOutsideSchedule
  const profileErrors = editor.errors[SECTION.PROFILE]
  // Mientras carga la lista (o si falla) se muestra la especialidad actual
  const specialtyOptions =
    specialties.options.length > 0
      ? specialties.options
      : [{ value: String(dentist.specialtyId), label: dentist.specialty }]

  return (
    <Card
      padding={false}
      title={
        <span className="flex flex-wrap items-center gap-2">
          {dentist.fullName}
          <StatusBadge status={dentist.status} />
          {accountInactive && (
            <StatusBadge tone="amber" dot={false}>
              Cuenta inactiva
            </StatusBadge>
          )}
        </span>
      }
      description={[maskEmail(dentist.email), dentist.phone].filter(Boolean).join(' · ')}
      actions={
        <Button
          variant={isActive ? 'danger-outline' : 'secondary'}
          size="sm"
          loading={status.isSaving && !status.isConfirming}
          onClick={isActive ? status.askDeactivate : status.activate}
        >
          {isActive ? 'Desactivar' : 'Activar'}
        </Button>
      }
    >
      {(accountInactive || missingSetup || outside.length > 0) && (
        <div className="space-y-3 px-5 pt-5">
          {accountInactive && (
            <Alert tone="warning">
              Su cuenta de acceso está inactiva: no puede entrar ni aparece para agendar. Se activa en{' '}
              <Link to={ROUTES.ADMIN_USERS} className="font-medium underline underline-offset-2">
                Usuarios
              </Link>
              .
            </Alert>
          )}
          {missingSetup && <Alert tone="warning">{missingSetup}</Alert>}
          {outside.length > 0 && (
            <Alert tone="warning" title={describeOutsideSchedule(outside.length)}>
              <p>Siguen vigentes. Reprográmelas o cancélelas si ya no se van a atender a esa hora.</p>
              <AppointmentsToReschedule appointments={outside} className="mt-2" />
              <Button variant="link" className="mt-2" loading={isRefreshing} onClick={refreshAppointments}>
                Actualizar lista
              </Button>
            </Alert>
          )}
        </div>
      )}

      <div className="px-5 pt-1">
        <Tabs items={TABS} value={tab} onChange={setTab} label="Secciones del odontólogo" />
      </div>

      {/* Mientras se guarda no se edita: la respuesta reemplaza el borrador de cada sección */}
      <fieldset disabled={editor.isSaving} className="min-w-0 p-5">
        {tab === 'profile' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Select
                label="Especialidad *"
                value={editor.draft.profile.specialtyId}
                onChange={(event) => editor.setProfile('specialtyId', event.target.value)}
                error={profileErrors.specialtyId}
                options={specialtyOptions}
              />
              {specialties.error && (
                <p className="mt-1 text-xs text-rose-700">
                  No se pudieron cargar las demás especialidades.{' '}
                  <Button variant="link" className="text-xs" onClick={specialties.retry}>
                    Reintentar
                  </Button>
                </p>
              )}
            </div>
            <FormField
              label="Número de colegiado *"
              autoComplete="off"
              value={editor.draft.profile.licenseNumber}
              onChange={(event) => editor.setProfile('licenseNumber', event.target.value)}
              error={profileErrors.licenseNumber}
            />
            <FormField label="Nombre" value={dentist.fullName} disabled hint="El nombre y el contacto se editan en Usuarios." />
            <FormField label="Correo" value={dentist.email} disabled />
          </div>
        )}

        {tab === 'services' && (
          <div className="space-y-6">
            <section>
              <h3 className="text-sm font-semibold text-slate-900">Servicios habilitados</h3>
              <p className="text-xs text-slate-500">Solo estos servicios se pueden agendar con este odontólogo.</p>
              <div className="mt-3">
                <ServicesChecklist
                  catalog={catalog}
                  dentist={dentist}
                  selectedIds={editor.draft.services}
                  onToggle={editor.toggleService}
                />
              </div>
            </section>
            <section>
              <h3 className="text-sm font-semibold text-slate-900">Horario semanal</h3>
              <p className="text-xs text-slate-500">
                Puede haber varios tramos por día. Las citas ya agendadas no cambian al editarlo.
              </p>
              <div className="mt-3 -mx-5">
                <WeeklyScheduleTable
                  editable
                  schedules={editor.draft.schedules}
                  errors={editor.errors[SECTION.SCHEDULES]}
                  onAdd={editor.addSchedule}
                  onChange={editor.updateSchedule}
                  onRemove={editor.removeSchedule}
                />
              </div>
            </section>
          </div>
        )}

        {tab === 'blocks' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Bloqueos próximos</h3>
                <p className="text-xs text-slate-500">Se aplican al momento, sin «Guardar».</p>
              </div>
              <Button variant="secondary" size="sm" icon="plus" onClick={() => setBlockOpen(true)}>
                Agregar bloqueo
              </Button>
            </div>
            <div className="-mx-5">
              <BlocksTable editable blocks={dentist.blocks} onRemove={removal.ask} />
            </div>
          </div>
        )}
      </fieldset>

      {(tab !== 'blocks' || isDirty) && (
        <footer className="space-y-3 border-t border-slate-100 px-5 py-4">
          {editor.saveError && (
            <Alert tone="error" onClose={editor.clearSaveError}>
              {editor.saveError}
            </Alert>
          )}
          <div className="flex flex-wrap items-center justify-end gap-2">
            {isDirty && <span className="mr-auto text-xs text-amber-700">Hay cambios sin guardar.</span>}
            <Button variant="secondary" onClick={editor.discard} disabled={!isDirty || editor.isSaving}>
              Descartar cambios
            </Button>
            <Button icon="check" onClick={save} disabled={!isDirty} loading={editor.isSaving}>
              Guardar
            </Button>
          </div>
        </footer>
      )}

      {blockOpen && (
        <BlockFormModal
          dentistId={dentist.id}
          onClose={closeBlockModal}
          onSaved={(block) => {
            closeBlockModal()
            onUpdate((current) => ({ ...current, blocks: insertBlock(current.blocks, block) }))
          }}
        />
      )}

      <ConfirmModal
        open={status.isConfirming}
        title="Desactivar odontólogo"
        confirmLabel="Sí, desactivar"
        isSaving={status.isSaving}
        error={status.error}
        onCancel={status.cancel}
        onConfirm={status.confirmDeactivate}
      >
        <p>
          {dentist.fullName} dejará de ofrecerse para agendar citas. Conserva su cuenta y puede seguir viendo su agenda;
          para quitarle el acceso, desactive la cuenta en Usuarios.
        </p>
        <p className="text-slate-500">Puede volver a activarlo cuando quiera.</p>
      </ConfirmModal>

      <ConfirmModal
        open={Boolean(removal.target)}
        title="Eliminar bloqueo"
        confirmLabel="Sí, eliminar"
        isSaving={removal.isSaving}
        error={removal.error}
        onCancel={removal.cancel}
        onConfirm={removal.confirm}
      >
        {removal.target && (
          <p>
            {removal.target.reason ? `«${removal.target.reason}», del ` : 'Del '}
            {formatDateTimeShort(removal.target.startsAt)} al {formatDateTimeShort(removal.target.endsAt)}. Esos espacios
            vuelven a ofrecerse según el horario semanal.
          </p>
        )}
      </ConfirmModal>
    </Card>
  )
}

export default DentistEditor
