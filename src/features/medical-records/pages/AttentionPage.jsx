import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import Breadcrumb from '@/components/common/Breadcrumb'
import PageContainer from '@/components/common/PageContainer'
import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import LoadingState from '@/components/ui/LoadingState'
import PageHeader from '@/components/ui/PageHeader'
import StatusBadge from '@/components/ui/StatusBadge'
import { APPOINTMENT_STATUS, APPOINTMENT_STATUS_LABELS } from '@/constants/appointmentStatus'
import { ROUTES } from '@/constants/routes'
import ConfirmModal from '@/features/dentists/components/ConfirmModal'
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges'
import { todayInClinic } from '@/utils/clinicTime'
import { ageFromBirthDate, formatShortDate, formatTime24 } from '@/utils/dateLabels'
import MedicalRecordDetails from '../components/MedicalRecordDetails'
import MedicalRecordForm from '../components/MedicalRecordForm'
import PreviousRecordsList from '../components/PreviousRecordsList'
import { useAttention } from '../hooks/useAttention'
import { useMedicalRecordForm } from '../hooks/useMedicalRecordForm'
import { attentionPermissions } from '../utils/attention'

function Field({ label, value }) {
  return (
    <div>
      <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-slate-900">{value ?? '—'}</dd>
    </div>
  )
}

/** Atención y expediente (odontólogo): datos del paciente, antecedentes y formulario del expediente. */
function AttentionPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const attention = useAttention(id)
  const { appointment, record, previousRecords, clearError } = attention
  const [noShowOpen, setNoShowOpen] = useState(false)
  const [saved, setSaved] = useState(false)
  const [now] = useState(() => new Date())

  const { isDirty, ...form } = useMedicalRecordForm({
    appointmentId: id,
    onSaved: (savedRecord) => {
      attention.addSavedRecord(savedRecord)
      setSaved(true)
    },
  })
  const blocker = useUnsavedChanges(isDirty)

  // Estables: Modal vuelve a tomar el foco si cambia onClose
  const closeNoShow = useCallback(() => {
    setNoShowOpen(false)
    clearError()
  }, [clearError])
  const stay = useCallback(() => {
    if (blocker.state === 'blocked') blocker.reset()
  }, [blocker])

  if (attention.isLoading) {
    return (
      <PageContainer>
        <LoadingState label="Cargando la cita…" />
      </PageContainer>
    )
  }

  if (!appointment) {
    return (
      <PageContainer>
        {attention.error && <Alert tone="error">{attention.error}</Alert>}
        <EmptyState
          icon="calendar"
          title={attention.notFound ? 'Cita no encontrada' : 'No se pudo cargar la cita'}
          description={attention.notFound ? `No existe la cita #${id} en su agenda.` : 'Intente de nuevo en unos minutos.'}
          action={
            <Button as={Link} to={ROUTES.DENTIST_AGENDA} variant="secondary" icon="arrow-left">
              Volver a la agenda
            </Button>
          }
        />
      </PageContainer>
    )
  }

  const { patient, service, status } = appointment
  const { canStart, canMarkNoShow, canEditRecord } = attentionPermissions(appointment, now)
  const today = todayInClinic(now)
  const isPending = status === APPOINTMENT_STATUS.PENDING
  const isCompleted = status === APPOINTMENT_STATUS.COMPLETED
  const isClosed = status === APPOINTMENT_STATUS.NO_SHOW || status === APPOINTMENT_STATUS.CANCELLED
  const dateLabel = formatShortDate(appointment.startsAt)
  const timeLabel = formatTime24(appointment.startsAt)
  // Al volver, la agenda se abre en el día de esta cita
  const agendaState = { date: appointment.date }

  const confirmNoShow = async () => {
    if (!(await attention.markNoShow())) return
    navigate(ROUTES.DENTIST_AGENDA, {
      state: {
        ...agendaState,
        message: `Cita de ${patient.fullName} marcada como No asistió. Se registró en la bitácora.`,
      },
    })
  }

  return (
    <PageContainer>
      <PageHeader
        breadcrumb={
          <Breadcrumb
            items={[
              { label: 'Mi agenda', to: ROUTES.DENTIST_AGENDA },
              { label: `Cita #${appointment.id} · ${dateLabel} · ${timeLabel} · ${service.name}` },
            ]}
          />
        }
        title={
          <span className="flex flex-wrap items-center gap-3">
            {patient.fullName}
            <StatusBadge status={status} />
          </span>
        }
        actions={
          (canStart || canMarkNoShow) && (
            <>
              {canMarkNoShow && (
                <Button variant="danger-outline" disabled={attention.isSaving} onClick={() => setNoShowOpen(true)}>
                  Paciente no se presentó
                </Button>
              )}
              {canStart && (
                <Button icon="activity" loading={attention.isSaving} onClick={attention.start}>
                  Iniciar atención
                </Button>
              )}
            </>
          )
        }
      />

      {saved && (
        <Alert tone="success" title="Expediente guardado." onClose={() => setSaved(false)}>
          La cita quedó como Completada y el cambio se registró en la bitácora.
        </Alert>
      )}

      {attention.error && !noShowOpen && <Alert tone="error">{attention.error}</Alert>}

      {isPending && (
        <Alert tone="warning" title="Esta cita está pendiente.">
          Recepción debe confirmarla antes de iniciar la atención.
        </Alert>
      )}

      {canStart && appointment.date !== today && (
        <Alert tone="warning" title={`Esta cita es del ${dateLabel}, no de hoy.`}>
          Al iniciar la atención ya no se podrá cancelar ni reprogramar.
        </Alert>
      )}

      {isClosed && (
        <Alert tone="warning" title="Esta cita está cerrada sin expediente.">
          La cita quedó en estado «{APPOINTMENT_STATUS_LABELS[status]}» y se registró en la bitácora. No se puede documentar
          una atención.
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="space-y-6">
          <Card title="Datos del paciente">
            <dl className="grid grid-cols-2 gap-4">
              <Field label="Identificación" value={patient.identification} />
              <Field label="Edad" value={patient.birthDate ? `${ageFromBirthDate(patient.birthDate, today)} años` : null} />
              <Field label="Teléfono" value={patient.phone} />
              <Field label="Emergencia" value={patient.emergencyContact} />
            </dl>
          </Card>

          <Card title="Antecedentes" description="Otros expedientes del paciente en la clínica.">
            {attention.recordsError ? (
              <Alert tone="error" title="No se pudieron cargar los expedientes">
                {attention.recordsError}
              </Alert>
            ) : (
              <PreviousRecordsList records={previousRecords} />
            )}
          </Card>

          {canMarkNoShow && (
            <Alert tone="info">
              <strong>Si el paciente no se presenta:</strong> la cita pasa a «No asistió», se registra en la bitácora y no se crea
              expediente.
            </Alert>
          )}
        </div>

        <Card
          title={isCompleted ? 'Expediente de la atención (guardado)' : 'Expediente de la atención'}
          description={canStart ? 'Pulse «Iniciar atención» para habilitar el formulario.' : undefined}
        >
          {record ? (
            <MedicalRecordDetails record={record} />
          ) : isCompleted || isClosed ? (
            <p className="text-sm text-slate-500">
              {attention.recordsError ? 'No se pudo cargar el expediente.' : 'No hay expediente asociado a esta cita.'}
            </p>
          ) : (
            <>
              <MedicalRecordForm id="medical-record-form" disabled={!canEditRecord || form.isSubmitting} {...form} />

              <div className="mt-5 border-t border-slate-100 pt-4">
                <Button variant="link" disabled title="La programa recepción al cerrar la atención">
                  Programar cita de seguimiento
                </Button>
                <p className="text-xs text-slate-500">
                  Recepción abre el agendamiento con este paciente y odontólogo al cerrar la atención.
                </p>
              </div>
            </>
          )}

          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button as={Link} to={ROUTES.DENTIST_AGENDA} state={agendaState} variant="secondary">
              Volver a la agenda
            </Button>
            {!isCompleted && !isClosed && (
              <Button type="submit" form="medical-record-form" icon="check" disabled={!canEditRecord} loading={form.isSubmitting}>
                Guardar expediente y completar cita
              </Button>
            )}
          </div>
        </Card>
      </div>

      <ConfirmModal
        open={noShowOpen}
        title="Marcar como «No asistió»"
        confirmLabel="Sí, no se presentó"
        isSaving={attention.isSaving}
        error={attention.error}
        onCancel={closeNoShow}
        onConfirm={confirmNoShow}
      >
        <p>
          La cita de <strong>{patient.fullName}</strong> de las {timeLabel} pasará a «No asistió», se registrará en la bitácora y
          no se creará expediente.
        </p>
      </ConfirmModal>

      <ConfirmModal
        open={blocker.state === 'blocked'}
        title="Expediente sin guardar"
        confirmLabel="Salir sin guardar"
        cancelLabel="Seguir editando"
        onCancel={stay}
        onConfirm={() => blocker.proceed()}
      >
        <p>Si sale ahora se pierde lo que escribió en el expediente. La cita sigue en atención.</p>
      </ConfirmModal>
    </PageContainer>
  )
}

export default AttentionPage
