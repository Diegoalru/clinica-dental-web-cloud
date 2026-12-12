import { useCallback, useEffect, useState } from 'react'
import { APPOINTMENT_STATUS } from '@/constants/appointmentStatus'
import { appointmentsService } from '@/features/appointments/services/appointmentsService'
import { toAppointmentDetail } from '@/features/appointments/utils/appointmentMapper'
import { medicalRecordsService } from '../services/medicalRecordsService'
import { splitRecords } from '../utils/attention'

/**
 * Atención de una cita: la cita (GET /appointments/:id), los expedientes del paciente
 * (GET /patients/:id/medical-records) y los cambios de estado que hace el odontólogo.
 * Si fallan solo los expedientes, la cita se muestra igual y el mensaje queda en `recordsError`.
 */
export function useAttention(id) {
  const [appointment, setAppointment] = useState(null)
  const [records, setRecords] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState(null)
  const [recordsError, setRecordsError] = useState(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    const loadRecords = (patientId) =>
      medicalRecordsService.listByPatient(patientId, { signal })
        .then((items) => {
          if (!signal.aborted) setRecords(items)
        })
        .catch((failure) => {
          if (!signal.aborted) setRecordsError(failure.message)
        })

    appointmentsService.get(id, { signal })
      .then((data) => {
        if (signal.aborted) return undefined
        setAppointment(toAppointmentDetail(data))
        return loadRecords(data.patientId)
      })
      .catch((failure) => {
        if (signal.aborted) return
        if (failure.status === 404) setNotFound(true)
        else setError(failure.message)
      })
      .finally(() => {
        if (!signal.aborted) setIsLoading(false)
      })
    return () => controller.abort()
  }, [id])

  // Devuelve true si el cambio se guardó; si no, deja el mensaje del API en `error`
  const changeStatus = async (request) => {
    setIsSaving(true)
    setError(null)
    try {
      const updated = await request()
      setAppointment(toAppointmentDetail(updated))
      return true
    } catch (failure) {
      setError(failure.message)
      return false
    } finally {
      setIsSaving(false)
    }
  }

  // El API ya completó la cita en la misma transacción: basta reflejarlo, sin volver a consultar
  const addSavedRecord = (record) => {
    setRecords((current) => [record, ...current])
    setAppointment((current) => ({ ...current, status: APPOINTMENT_STATUS.COMPLETED }))
  }

  const { current, previous } = splitRecords(records, appointment?.id)

  return {
    appointment,
    record: current,
    previousRecords: previous,
    isLoading,
    notFound,
    error,
    recordsError,
    isSaving,
    clearError: useCallback(() => setError(null), []),
    start: () => changeStatus(() => appointmentsService.startAttention(id)),
    markNoShow: () => changeStatus(() => appointmentsService.markNoShow(id)),
    addSavedRecord,
  }
}
