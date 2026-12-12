import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import FormField from '@/components/ui/FormField'
import Modal from '@/components/ui/Modal'
import Textarea from '@/components/ui/Textarea'
import { useSpecialtyForm } from '../hooks/useSpecialtyForm'

/** Modal para crear una especialidad. Se monta solo mientras está abierto. */
function SpecialtyFormModal({ onClose, onSaved }) {
  const { field, errors, isSubmitting, formError, onSubmit } = useSpecialtyForm({ onSaved })

  return (
    <Modal
      open
      onClose={onClose}
      title="Nueva especialidad"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="specialty-form" loading={isSubmitting}>
            Crear especialidad
          </Button>
        </>
      }
    >
      <form id="specialty-form" onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <Alert tone="error">{formError}</Alert>}
        <FormField label="Nombre *" autoComplete="off" error={errors.name?.message} {...field('name')} />
        <Textarea label="Descripción" rows={2} error={errors.description?.message} {...field('description')} />
      </form>
    </Modal>
  )
}

export default SpecialtyFormModal
