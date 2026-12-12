// Los encabezados de seguridad viven en dos archivos: el de Azure y el de Docker. Deben decir lo mismo.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')
const azureHeaders = JSON.parse(read('public/staticwebapp.config.json')).globalHeaders
const nginx = read('nginx.conf')
const azure = azureHeaders['Content-Security-Policy']
const docker = nginx.match(/set \$csp "([^"]+)"/)[1]

test('Azure y nginx usan la misma CSP, salvo el origen del API', () => {
  const apiOrigin = azure.match(/connect-src 'self' (https:\/\/[^\s;]+)/)[1]
  assert.equal(docker.replace('__API_ORIGIN__', apiOrigin), azure)
})

test('la CSP no abre la puerta a scripts en línea ni de otros sitios', () => {
  assert.match(azure, /script-src 'self';/)
  assert.doesNotMatch(azure, /unsafe-|\*/)
})

test('solo OpenStreetMap se puede mostrar dentro de un iframe', () => {
  for (const policy of [azure, docker]) {
    const sources = policy.split(';').map((item) => item.trim()).filter((item) => item.startsWith('frame-src '))
    assert.deepEqual(sources, ['frame-src https://www.openstreetmap.org'])
  }
})

test('la geolocalización es solo para la propia aplicación, igual en Azure y en cada bloque de nginx', () => {
  const expected = 'camera=(), microphone=(), geolocation=(self)'
  assert.equal(azureHeaders['Permissions-Policy'], expected)

  const policies = [...nginx.matchAll(/add_header Permissions-Policy "([^"]+)"/g)].map((match) => match[1])
  assert.deepEqual(policies, [expected, expected, expected])
})
