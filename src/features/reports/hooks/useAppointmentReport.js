import { useEffect, useState } from 'react'
import { todayInClinic } from '@/utils/clinicTime'
import { reportsService } from '../services/reportsService'
import {
  defaultReportFilters,
  toFilterOption,
  toReportParams,
  toReportView,
  validateReportFilters,
} from '../utils/reportMapper'

/**
 * Reporte de citas del administrador: filtros del formulario, opciones de los selects (GET /reports/filters)
 * y el reporte del último período aplicado (GET /reports/appointments). La página solo pinta.
 */
export function useAppointmentReport() {
  const [filters, setFilters] = useState(() => defaultReportFilters(todayInClinic()))
  const [applied, setApplied] = useState(filters)
  const [fieldErrors, setFieldErrors] = useState({})
  const [options, setOptions] = useState({ dentists: [], services: [] })
  const [optionsError, setOptionsError] = useState(null)
  const [report, setReport] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadVersion, setReloadVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    reportsService.filters({ signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          setOptions({ dentists: data.dentists.map(toFilterOption), services: data.services.map(toFilterOption) })
        }
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setOptionsError(failure.message)
      })
    return () => controller.abort()
  }, [reloadVersion])

  useEffect(() => {
    const controller = new AbortController()
    reportsService.summary(toReportParams(applied), { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setReport(toReportView(data))
      })
      .catch((failure) => {
        if (controller.signal.aborted) return
        setReport(null)
        setError(failure.message)
        if (failure.hasFieldErrors) setFieldErrors(failure.fieldErrors)
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })
    return () => controller.abort()
  }, [applied, reloadVersion])

  /** Props para FormField o Select: valor, cambio y error del campo. */
  const field = (key) => ({
    value: filters[key],
    error: fieldErrors[key],
    onChange: (event) => {
      const { value } = event.target
      setFilters((current) => ({ ...current, [key]: value }))
      setFieldErrors((current) => (current[key] ? { ...current, [key]: undefined } : current))
    },
  })

  /** Valida en el navegador y, si está bien, pide el reporte (también sirve para refrescar). */
  const apply = () => {
    const errors = validateReportFilters(filters)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return
    setError(null)
    setIsLoading(true)
    setApplied({ ...filters })
  }

  const retry = () => {
    setError(null)
    setOptionsError(null)
    setIsLoading(true)
    setReloadVersion((value) => value + 1)
  }

  return { field, options, optionsError, report, isLoading, error, apply, retry }
}
