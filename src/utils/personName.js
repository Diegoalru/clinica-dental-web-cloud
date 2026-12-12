// Nombre de una persona sin el "Dr." o "Dra." con el que se guardan los odontólogos.

const TITLE = /^dra?\.?\s+/i

const withoutTitle = (fullName) => (fullName ?? '').trim().replace(TITLE, '')

/** Primer nombre para el saludo: "Dra. Ana Mora" → "Ana". */
export function firstName(fullName) {
  return withoutTitle(fullName).split(/\s+/)[0]
}

/** Inicial para el avatar: "Dra. Ana Mora" → "A". */
export function personInitial(fullName) {
  return withoutTitle(fullName).charAt(0).toUpperCase()
}
