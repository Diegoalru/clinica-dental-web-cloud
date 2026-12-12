// La política de seguridad de contenido vive en dos archivos: la de Azure y la de Docker. Deben decir lo mismo.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')
const azure = JSON.parse(read('public/staticwebapp.config.json')).globalHeaders['Content-Security-Policy']
const docker = read('nginx.conf').match(/set \$csp "([^"]+)"/)[1]

test('Azure y nginx usan la misma CSP, salvo el origen del API', () => {
  const apiOrigin = azure.match(/connect-src 'self' (https:\/\/[^\s;]+)/)[1]
  assert.equal(docker.replace('__API_ORIGIN__', apiOrigin), azure)
})

test('la CSP no abre la puerta a scripts en línea ni de otros sitios', () => {
  assert.match(azure, /script-src 'self';/)
  assert.doesNotMatch(azure, /unsafe-|\*/)
})
