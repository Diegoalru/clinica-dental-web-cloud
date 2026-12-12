// Reglas de los formularios de servicio y especialidad (React Hook Form). Repiten las del API:
// SaveServiceRequest.cs y CreateSpecialtyRequest.cs. Si cambian allá, hay que cambiarlas aquí; el API siempre
// vuelve a validar.

const MIN_DURATION = 5
const MAX_DURATION = 480
// Lo máximo que cabe en services.price, que es numeric(10,2)
const MAX_PRICE = 99_999_999.99

const length = (value) => (typeof value === 'string' ? value.trim().length : 0)

const requiredName = (max) => ({
  validate: (value) => {
    if (length(value) === 0) return 'El nombre es obligatorio.'
    return length(value) <= max || `El nombre no puede superar los ${max} caracteres.`
  },
})

const optionalDescription = (max) => ({
  validate: (value) => length(value) <= max || `La descripción no puede superar los ${max} caracteres.`,
})

export const serviceRules = {
  name: requiredName(120),
  description: optionalDescription(500),
  durationMinutes: {
    required: 'La duración es obligatoria.',
    validate: (value) => {
      const minutes = Number(value)
      if (!Number.isInteger(minutes)) return 'La duración debe ser un número entero de minutos.'
      return (
        (minutes >= MIN_DURATION && minutes <= MAX_DURATION) ||
        `La duración debe estar entre ${MIN_DURATION} y ${MAX_DURATION} minutos.`
      )
    },
  },
  price: {
    required: 'El precio es obligatorio.',
    validate: (value) => {
      const price = Number(value)
      if (Number.isNaN(price) || price < 0 || price > MAX_PRICE) return 'El precio debe estar entre 0 y 99 999 999,99.'
      return Math.round(price * 100) / 100 === price || 'El precio puede tener máximo 2 decimales.'
    },
  },
  status: { required: 'El estado es obligatorio.' },
}

export const specialtyRules = {
  name: requiredName(100),
  description: optionalDescription(300),
}
