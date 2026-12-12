// Distancia entre dos puntos del mapa. Coordenadas en grados: { latitude, longitude }.

const EARTH_RADIUS_KM = 6371

const toRadians = (degrees) => (degrees * Math.PI) / 180

/**
 * Distancia en línea recta sobre la superficie de la Tierra (fórmula de Haversine), en kilómetros.
 *
 * @param {{ latitude: number, longitude: number }} from
 * @param {{ latitude: number, longitude: number }} to
 */
export function distanceInKm(from, to) {
  const latitudeDelta = toRadians(to.latitude - from.latitude)
  const longitudeDelta = toRadians(to.longitude - from.longitude)
  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) * Math.cos(toRadians(to.latitude)) * Math.sin(longitudeDelta / 2) ** 2
  // Math.min: el redondeo puede dejar un valor apenas mayor que 1 en puntos opuestos, y asin daría NaN
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)))
}

/**
 * Distancia para mostrar: en metros (de 10 en 10) si es menor que 1 km, o en kilómetros con un decimal.
 * Ejemplos: "350 m", "4,2 km".
 *
 * @param {number} km
 */
export function formatDistance(km) {
  const meters = Math.round(km * 100) * 10
  if (meters < 1000) return `${meters} m`
  return `${km.toFixed(1).replace('.', ',').replace(',0', '')} km`
}
