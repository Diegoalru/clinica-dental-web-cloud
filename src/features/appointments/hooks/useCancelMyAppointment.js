import { useCallback, useState } from 'react'
import { appointmentsService } from '../services/appointmentsService'
import { canPatientCancel, PATIENT_CANCEL_MIN_MINUTES } from '../utils/appointmentMapper'

/**
 * Cancelación de una cita desde el portal del paciente: la cita elegida, el motivo obligatorio y el envío al API.
 * `onCancelled` se llama al guardar; `onConflict`, si la cita cambió mientras tanto (409) y la lista quedó vieja.
 */
export function useCancelMyAppointment({ onCancelled, onConflict }) {
  const [appointment, setAppointment] = useState(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState(null)
  const [error, setError] = useState(null)
  const [isSaving, setIsSaving] = useState(false)

  const open = (item) => {
    setAppointment(item)
    setReason('')
    setReasonError(null)
    setError(null)
  }

  // Estable entre renders: Modal vuelve a tomar el foco cuando cambia su onClose
  const close = useCallback(() => {
    if (!isSaving) setAppointment(null)
  }, [isSaving])

  const changeReason = (value) => {
    setReason(value)
    setReasonError(null)
  }

  const submit = async () => {
    const remarks = reason.trim()
    if (!remarks) {
      setReasonError('Indique el motivo de la cancelación.')
      return
    }
    // El modal pudo quedar abierto hasta pasar el límite
    if (!canPatientCancel(appointment, new Date())) {
      setError(`Ya no es posible cancelar: faltan menos de ${PATIENT_CANCEL_MIN_MINUTES} minutos para la cita. Comuníquese con recepción al 2222-0000.`)
      return
    }

    setIsSaving(true)
    setError(null)
    try {
      await appointmentsService.cancel(appointment.id, remarks)
      setAppointment(null)
      onCancelled(appointment)
    } catch (failure) {
      setError(failure.message)
      if (failure.isConflict) onConflict()
    } finally {
      setIsSaving(false)
    }
  }

  return { appointment, reason, reasonError, error, isSaving, open, close, changeReason, submit }
}
