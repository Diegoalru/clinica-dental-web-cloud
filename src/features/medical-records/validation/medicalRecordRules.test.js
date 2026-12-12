import assert from 'node:assert/strict'
import test from 'node:test'
import { medicalRecordRules } from './medicalRecordRules.js'

test('examen físico, diagnóstico y plan de tratamiento son obligatorios, sin contar espacios', () => {
  for (const field of ['physicalExam', 'diagnosis', 'treatmentPlan']) {
    const { validate } = medicalRecordRules[field]
    assert.equal(validate('Caries en pieza 46'), true)
    for (const empty of ['', '   ', ' \n ', undefined]) assert.match(validate(empty), /es obligatorio\.$/)
  }
})

test('síntomas, prescripciones y notas son opcionales', () => {
  for (const field of ['symptoms', 'prescriptions', 'clinicalNotes']) {
    assert.equal(medicalRecordRules[field].validate, undefined)
  }
})

test('los largos máximos son los del API', () => {
  const limits = Object.fromEntries(Object.entries(medicalRecordRules).map(([field, rule]) => [field, rule.maxLength.value]))
  assert.deepEqual(limits, {
    symptoms: 2000,
    physicalExam: 4000,
    diagnosis: 2000,
    treatmentPlan: 4000,
    prescriptions: 2000,
    clinicalNotes: 4000,
  })
})
