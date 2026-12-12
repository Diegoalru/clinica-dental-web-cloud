/** Expediente guardado, solo lectura. */
function MedicalRecordDetails({ record }) {
  return (
    <dl className="space-y-3 text-sm">
      {[
        ['Síntomas / motivo de consulta', record.symptoms],
        ['Examen físico', record.physicalExam],
        ['Diagnóstico', record.diagnosis],
        ['Plan de tratamiento', record.treatmentPlan],
        ['Prescripciones', record.prescriptions],
        ['Notas clínicas', record.clinicalNotes],
      ].map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</dt>
          <dd className="mt-0.5 break-words whitespace-pre-line text-slate-800">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  )
}

export default MedicalRecordDetails
