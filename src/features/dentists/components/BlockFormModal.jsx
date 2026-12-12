import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import FormField from '@/components/ui/FormField'
import Modal from '@/components/ui/Modal'
import { todayInClinic } from '@/utils/clinicTime'
import { useBlockForm } from '../hooks/useBlockForm'
import AppointmentsToReschedule from './AppointmentsToReschedule'

/**
 * Modal para agregar un bloqueo. Se guarda al momento; si choca con citas, las lista y no lo crea.
 * Se monta solo mientras está abierto, así cada apertura empieza con el formulario limpio.
 */
function BlockFormModal({ dentistId, onClose, onSaved }) {
  const { field, errors, isSubmitting, formError, conflicts, onSubmit } = useBlockForm({ dentistId, onSaved })
  const today = todayInClinic()

  return (
    <Modal
      open
      onClose={onClose}
      title="Agregar bloqueo"
      description="Vacaciones, reuniones o permisos. Quita esos espacios de la agenda."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="block-form" loading={isSubmitting}>
            Agregar bloqueo
          </Button>
        </>
      }
    >
      <form id="block-form" onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && (
          <Alert tone="error">
            {formError}
            {conflicts.length > 0 && <AppointmentsToReschedule appointments={conflicts} className="mt-2" />}
          </Alert>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Desde (fecha) *" type="date" min={today} error={errors.startDate?.message} {...field('startDate')} />
          <FormField label="Desde (hora) *" type="time" error={errors.startTime?.message} {...field('startTime')} />
          <FormField label="Hasta (fecha) *" type="date" min={today} error={errors.endDate?.message} {...field('endDate')} />
          <FormField label="Hasta (hora) *" type="time" error={errors.endTime?.message} {...field('endTime')} />
          <FormField
            label="Motivo"
            className="sm:col-span-2"
            autoComplete="off"
            error={errors.reason?.message}
            {...field('reason')}
          />
        </div>
      </form>
    </Modal>
  )
}

export default BlockFormModal
