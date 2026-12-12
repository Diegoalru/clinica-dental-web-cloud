import { useState } from 'react'
import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import { ROUTES } from '@/constants/routes'
import { formatClinicDateTime } from '@/utils/clinicTime'
import { patientsService } from '../services/patientsService'

function PatientInvitationModal({ patient, onClose }) {
  const [invitation, setInvitation] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(false)

  const issue = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await patientsService.invite(patient.id)
      const link = `${window.location.origin}${ROUTES.ACTIVATE_PATIENT}#token=${encodeURIComponent(response.token)}`
      setInvitation({ link, expiresAt: response.expiresAt })
    } catch (failure) {
      setError(failure.message)
    } finally {
      setLoading(false)
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(invitation.link)
      setCopied(true)
      setError(null)
    } catch {
      setError('No se pudo copiar automáticamente. Seleccione el enlace y cópielo manualmente.')
    }
  }

  return (
    <Modal open onClose={loading ? undefined : onClose} title={`Invitar a ${patient.fullName}`}
      description="El paciente creará su propia contraseña al abrir el enlace." size="md"
      footer={<Button variant="secondary" onClick={onClose} disabled={loading}>Cerrar</Button>}>
      <div className="space-y-4">
        {error && <Alert tone="error">{error}</Alert>}
        {!invitation ? (
          <>
            <p className="text-sm text-slate-700">El enlace caduca en 24 horas y solo puede usarse una vez.
              Generar uno nuevo invalida cualquier enlace anterior de este paciente.</p>
            <Button onClick={issue} loading={loading}>Generar enlace</Button>
          </>
        ) : (
          <>
            <Alert tone="success">Enlace creado. Entréguelo únicamente al paciente.</Alert>
            <label className="block text-sm font-medium text-slate-700" htmlFor="patient-invitation-link">Enlace de activación</label>
            <input id="patient-invitation-link" readOnly value={invitation.link}
              onFocus={(event) => event.target.select()}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800" />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-600">Vence: {formatClinicDateTime(invitation.expiresAt)}</span>
              <Button onClick={copy}>{copied ? 'Copiado' : 'Copiar enlace'}</Button>
            </div>
            <p className="text-xs text-slate-500">Al cerrar esta ventana, el enlace dejará de mostrarse.
              Si se pierde, genere otro.</p>
          </>
        )}
      </div>
    </Modal>
  )
}

export default PatientInvitationModal
