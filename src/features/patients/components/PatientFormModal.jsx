import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import Checkbox from '@/components/ui/Checkbox'
import FormField from '@/components/ui/FormField'
import Modal from '@/components/ui/Modal'
import { usePatientForm } from '../hooks/usePatientForm'

/** Formulario de la ficha clínica. El acceso al portal se gestiona por separado. */
function PatientFormModal({ open, onClose, onSaved, initialValues }) {
  const { field, errors, isSubmitting, formError, onSubmit, reset } = usePatientForm({ initialValues, onSaved })
  const editing = Boolean(initialValues?.id)

  const close = () => {
    if (isSubmitting) return
    reset()
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title={editing ? 'Editar paciente' : 'Registrar paciente'}
      description="Los campos marcados con * son obligatorios."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form="patient-form" loading={isSubmitting}>
            Guardar paciente
          </Button>
        </>
      }
    >
      <form id="patient-form" onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <Alert tone="error">{formError}</Alert>}
        {editing && initialValues.userId && (
          <Alert tone="info">El correo de contacto de esta ficha no cambia el correo de inicio de sesión del paciente.</Alert>
        )}

        <FormField label="Nombre completo *" autoComplete="off" error={errors.fullName?.message} {...field('fullName')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Identificación *"
            hint="Cédula, DIMEX o pasaporte."
            error={errors.identification?.message}
            {...field('identification')}
          />
          <FormField label="Fecha de nacimiento" type="date" error={errors.birthDate?.message} {...field('birthDate')} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Teléfono" type="tel" error={errors.phone?.message} {...field('phone')} />
          <FormField label="Correo electrónico" type="email" hint="Correo de contacto; no crea una cuenta del portal."
            error={errors.email?.message} {...field('email')} />
        </div>
        <FormField
          label="Contacto de emergencia"
          hint="Nombre y teléfono."
          error={errors.emergencyContact?.message}
          {...field('emergencyContact')}
        />

        <div className="space-y-3 rounded-lg bg-slate-50 p-4">
          {editing && initialValues.dataConsentAt ? (
            <p className="text-sm text-slate-700">Consentimiento registrado. Esta fecha no se borra al editar la ficha.</p>
          ) : (
            <Checkbox
              label={editing ? 'Registrar consentimiento de tratamiento de datos' : 'Consentimiento de tratamiento de datos *'}
              description="Se guarda la fecha y hora de aceptación."
              error={errors.acceptsDataConsent?.message}
              {...field('acceptsDataConsent')}
            />
          )}
          {!editing && <p className="text-xs text-slate-600">Se crea solo la ficha clínica. El paciente podrá obtener acceso al portal después.</p>}
        </div>
      </form>
    </Modal>
  )
}

export default PatientFormModal
