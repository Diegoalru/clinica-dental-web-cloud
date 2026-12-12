import { useState } from 'react'
import { CLINIC } from '@/constants/clinic'
import { distanceInKm } from '@/utils/distance'

// Códigos de GeolocationPositionError: 1 = permiso denegado, 2 = posición no disponible, 3 = tiempo agotado
const ERROR_MESSAGES = {
  1: 'No hay permiso para usar su ubicación. Actívelo en la configuración del navegador e intente de nuevo.',
  2: 'No se pudo obtener su ubicación. Revise que esté activada en su dispositivo e intente de nuevo.',
  3: 'La ubicación tardó demasiado en responder. Intente de nuevo.',
}

const OPTIONS = { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 }

/**
 * Distancia en línea recta desde la ubicación del usuario hasta la clínica. El navegador pide el permiso al llamar
 * a `calculate`. La ubicación solo se usa para el cálculo: no se guarda ni se envía al API.
 */
export function useClinicDistance() {
  const [distanceKm, setDistanceKm] = useState(null)
  const [error, setError] = useState(null)
  const [isLocating, setIsLocating] = useState(false)

  const calculate = () => {
    setDistanceKm(null)
    if (!navigator.geolocation) {
      setError('Su navegador no permite obtener la ubicación. Use el mapa para ver cómo llegar.')
      return
    }

    setError(null)
    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setDistanceKm(distanceInKm(coords, CLINIC.location))
        setIsLocating(false)
      },
      (failure) => {
        setError(ERROR_MESSAGES[failure.code] ?? ERROR_MESSAGES[2])
        setIsLocating(false)
      },
      OPTIONS,
    )
  }

  return { distanceKm, error, isLocating, calculate }
}
