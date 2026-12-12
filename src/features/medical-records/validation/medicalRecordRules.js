// Reglas del expediente clínico en formato de React Hook Form. Repiten las del API (SaveMedicalRecordRequest):
// examen físico, diagnóstico y plan de tratamiento son obligatorios; el resto es opcional.
const maxLength = (value) => ({ value, message: `Máximo ${value} caracteres.` })

const requiredText = (message) => ({
  validate: (value) => Boolean(value?.trim()) || message,
})

export const medicalRecordRules = {
  symptoms: { maxLength: maxLength(2000) },
  physicalExam: { ...requiredText('El examen físico es obligatorio.'), maxLength: maxLength(4000) },
  diagnosis: { ...requiredText('El diagnóstico es obligatorio.'), maxLength: maxLength(2000) },
  treatmentPlan: { ...requiredText('El plan de tratamiento es obligatorio.'), maxLength: maxLength(4000) },
  prescriptions: { maxLength: maxLength(2000) },
  clinicalNotes: { maxLength: maxLength(4000) },
}
