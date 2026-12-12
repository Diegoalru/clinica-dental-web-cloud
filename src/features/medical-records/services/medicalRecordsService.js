import { ApiService } from '@/api'

const appointmentsApi = new ApiService('/appointments')
const patientsApi = new ApiService('/patients')

/** Llamadas al API del expediente clínico. Solo para el odontólogo, con sus citas y pacientes. */
export const medicalRecordsService = {
  /** GET /patients/:id/medical-records (todos los expedientes del paciente, del más reciente al más antiguo) */
  listByPatient(patientId, config) {
    return patientsApi.get(`/${patientId}/medical-records`, config)
  },

  /**
   * POST /appointments/:id/medical-record. Guarda el expediente y marca la cita COMPLETED en la misma transacción.
   * Obligatorios: physicalExam, diagnosis, treatmentPlan. Responde 400 con errores por campo y 409 si la cita no
   * está en atención o ya tiene expediente.
   */
  create(appointmentId, { symptoms, physicalExam, diagnosis, treatmentPlan, prescriptions, clinicalNotes }) {
    return appointmentsApi.post(`/${appointmentId}/medical-record`, {
      symptoms: symptoms || null,
      physicalExam,
      diagnosis,
      treatmentPlan,
      prescriptions: prescriptions || null,
      clinicalNotes: clinicalNotes || null,
    })
  },
}
