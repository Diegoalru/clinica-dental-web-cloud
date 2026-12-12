import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import { describeDeactivation } from '../utils/userMapper'

/** Confirmación para desactivar una cuenta. Si el API la rechaza, el motivo se muestra aquí mismo. */
function UserStatusModal({ user, isSaving, error, onCancel, onConfirm }) {
  return (
    <Modal
      open={Boolean(user)}
      onClose={onCancel}
      title="Desactivar cuenta"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={isSaving}>
            Volver
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={isSaving}>
            Sí, desactivar
          </Button>
        </>
      }
    >
      {user && (
        <div className="space-y-4">
          {error && <Alert tone="error">{error}</Alert>}
          <p className="text-sm text-slate-700">{describeDeactivation(user)}</p>
          <p className="text-sm text-slate-500">Puede volver a activarla cuando quiera.</p>
        </div>
      )}
    </Modal>
  )
}

export default UserStatusModal
