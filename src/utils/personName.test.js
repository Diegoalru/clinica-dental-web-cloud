import assert from 'node:assert/strict'
import test from 'node:test'
import { firstName, personInitial } from './personName.js'

test('el saludo y la inicial ignoran "Dr." y "Dra."', () => {
  for (const [fullName, name, initial] of [
    ['Dra. Ana Mora', 'Ana', 'A'],
    ['Dr. Luis Rojas', 'Luis', 'L'],
    ['dra ana mora', 'ana', 'A'],
    ['  Dr.  Óscar Díaz ', 'Óscar', 'Ó'],
  ]) {
    assert.equal(firstName(fullName), name)
    assert.equal(personInitial(fullName), initial)
  }
})

test('no confunde con un título los nombres que empiezan parecido', () => {
  assert.equal(firstName('Drake Solís'), 'Drake')
  assert.equal(personInitial('Drake Solís'), 'D')
  assert.equal(firstName('Sofía Castro'), 'Sofía')
})

test('sin nombre devuelve texto vacío', () => {
  assert.equal(firstName(undefined), '')
  assert.equal(personInitial(null), '')
})
