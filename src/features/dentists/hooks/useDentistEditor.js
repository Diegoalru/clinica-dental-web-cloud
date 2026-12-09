import { useState } from 'react'
import { ApiError } from '@/api'
import { dentistsService } from '../services/dentistsService'
import {
  changedSections,
  SECTION,
  SECTION_LABELS,
  suggestPeriod,
  toDraft,
  toProfileBody,
  toScheduleItems,
} from '../utils/dentistMapper'
import { validateProfile, validateSchedules } from '../validation/dentistRules'

const NO_ERRORS = { [SECTION.PROFILE]: {}, [SECTION.SCHEDULES]: {} }

const VALIDATE = {
  [SECTION.PROFILE]: validateProfile,
  [SECTION.SCHEDULES]: validateSchedules,
}

const SEND = {
  [SECTION.PROFILE]: (id, draft) => dentistsService.update(id, toProfileBody(draft)),
  [SECTION.SERVICES]: (id, draft) => dentistsService.setServices(id, draft),
  [SECTION.SCHEDULES]: (id, draft) => dentistsService.setSchedules(id, toScheduleItems(draft)),
}

const without = (object, key) => Object.fromEntries(Object.entries(object).filter(([name]) => name !== String(key)))

/**
 * Borrador del perfil, los servicios y el horario de un odontólogo. `dentist` es lo guardado; las secciones que
 * difieren son `changed` y solo esas se envían al guardar, cada una a su endpoint.
 *
 * Si una falla, las anteriores ya quedaron guardadas, las demás siguen en el borrador y `saveError` dice cuál fue.
 * `onUpdated(ficha, seccion)` recibe la respuesta de cada sección; `onSaved()` avisa cuando se guardaron todas.
 * `save` devuelve la sección con problemas, o null si todo salió bien.
 *
 * Los bloqueos y el estado no pasan por aquí: se aplican al momento (useBlockForm, useBlockRemoval y
 * useDentistStatus).
 */
export function useDentistEditor({ dentist, onUpdated, onSaved }) {
  const [draft, setDraft] = useState(() => toDraft(dentist))
  const [errors, setErrors] = useState(NO_ERRORS)
  const [saveError, setSaveError] = useState(null)
  const [isSaving, setIsSaving] = useState(false)

  const changed = changedSections(draft, dentist)

  const setSection = (section, updater) =>
    setDraft((current) => ({ ...current, [section]: updater(current[section]) }))
  const clearError = (section, key) =>
    setErrors((current) => ({ ...current, [section]: without(current[section], key) }))

  const save = async () => {
    setSaveError(null)
    const found = { ...NO_ERRORS }
    for (const section of changed) {
      if (VALIDATE[section]) found[section] = VALIDATE[section](draft[section])
    }
    setErrors(found)
    const invalid = changed.find((section) => Object.keys(found[section] ?? {}).length > 0)
    if (invalid) return invalid

    setIsSaving(true)
    try {
      for (const section of changed) {
        try {
          const updated = await SEND[section](dentist.id, draft[section])
          onUpdated?.(updated, section)
          // Lo que quedó guardado (por ejemplo, el colegiado sin espacios)
          setDraft((current) => ({ ...current, [section]: toDraft(updated)[section] }))
        } catch (failure) {
          const message = failure instanceof ApiError ? failure.message : 'Ocurrió un error inesperado. Intente de nuevo.'
          setSaveError(`No se pudo guardar ${SECTION_LABELS[section]}. ${message}`)
          if (section === SECTION.PROFILE && failure.fieldErrors)
            setErrors((current) => ({ ...current, [section]: failure.fieldErrors }))
          return section
        }
      }
    } finally {
      setIsSaving(false)
    }
    onSaved?.()
    return null
  }

  return {
    draft,
    changed,
    isDirty: changed.length > 0,
    errors,
    saveError,
    clearSaveError: () => setSaveError(null),
    isSaving,
    save,

    discard: () => {
      setDraft(toDraft(dentist))
      setErrors(NO_ERRORS)
      setSaveError(null)
    },

    setProfile: (field, value) => {
      setSection(SECTION.PROFILE, (profile) => ({ ...profile, [field]: value }))
      clearError(SECTION.PROFILE, field)
    },

    toggleService: (serviceId) =>
      setSection(SECTION.SERVICES, (ids) =>
        ids.includes(serviceId) ? ids.filter((id) => id !== serviceId) : [...ids, serviceId],
      ),

    addSchedule: (dayOfWeek) =>
      setSection(SECTION.SCHEDULES, (schedules) => [...schedules, suggestPeriod(schedules, dayOfWeek)]),

    // Al cambiar un tramo se quitan los errores de todos: un traslape depende de los dos
    updateSchedule: (id, field, value) => {
      setSection(SECTION.SCHEDULES, (schedules) =>
        schedules.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
      )
      setErrors((current) => ({ ...current, [SECTION.SCHEDULES]: {} }))
    },

    removeSchedule: (id) => {
      setSection(SECTION.SCHEDULES, (schedules) => schedules.filter((item) => item.id !== id))
      setErrors((current) => ({ ...current, [SECTION.SCHEDULES]: {} }))
    },
  }
}
