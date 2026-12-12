import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'

/** Confirmación corta. Si el API rechaza la acción, `error` se muestra aquí mismo sin cerrar el modal. */
function ConfirmModal({ open, title, confirmLabel, cancelLabel = 'Volver', isSaving = false, error, onCancel, onConfirm, children }) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={isSaving}>
            {cancelLabel}
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={isSaving}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-sm text-slate-700">
        {error && <Alert tone="error">{error}</Alert>}
        {children}
      </div>
    </Modal>
  )
}

export default ConfirmModal
