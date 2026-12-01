import assert from 'node:assert/strict'
import test from 'node:test'
import { buildApp } from '../src/app.js'

test('health endpoint reports that persistence is not configured', async (context) => {
  const app = await buildApp({ logger: false })
  context.after(() => app.close())

  const response = await app.inject({
    method: 'GET',
    url: '/api/v1/health',
  })

  assert.equal(response.statusCode, 200)
  assert.deepEqual(response.json().persistence, {
    configured: false,
    provider: 'not-configured',
  })
})

test('pet endpoint rejects invalid species before reaching persistence', async (context) => {
  const app = await buildApp({ logger: false })
  context.after(() => app.close())

  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/pets',
    payload: {
      name: 'Niko',
      species: 'dragón',
    },
  })

  assert.equal(response.statusCode, 400)
  assert.equal(response.json().error.code, 'VALIDATION_ERROR')
})

test('pet endpoint rejects names containing only spaces', async (context) => {
  const app = await buildApp({ logger: false })
  context.after(() => app.close())

  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/pets',
    payload: {
      name: '   ',
      species: 'gato',
    },
  })

  assert.equal(response.statusCode, 400)
  assert.equal(response.json().error.code, 'VALIDATION_ERROR')
})

test('valid pet payload reports unavailable persistence explicitly', async (context) => {
  const app = await buildApp({ logger: false })
  context.after(() => app.close())

  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/pets',
    payload: {
      name: 'Niko',
      species: 'perro',
      birthDate: '',
      weight: null,
    },
  })

  assert.equal(response.statusCode, 503)
  assert.equal(response.json().error.code, 'PERSISTENCE_NOT_CONFIGURED')
})

test('valid reminder payload reports unavailable persistence explicitly', async (context) => {
  const app = await buildApp({ logger: false })
  context.after(() => app.close())

  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/pets/pet-1/reminders',
    payload: {
      title: 'Control veterinario',
      type: 'Cita veterinaria',
      date: '2026-12-10',
    },
  })

  assert.equal(response.statusCode, 503)
  assert.equal(response.json().error.code, 'PERSISTENCE_NOT_CONFIGURED')
})

test('reminder endpoint rejects an impossible calendar date', async (context) => {
  const app = await buildApp({ logger: false })
  context.after(() => app.close())

  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/pets/pet-1/reminders',
    payload: {
      title: 'Vacuna',
      type: 'Vacuna',
      date: '2026-02-31',
    },
  })

  assert.equal(response.statusCode, 400)
  assert.equal(response.json().error.code, 'VALIDATION_ERROR')
})
