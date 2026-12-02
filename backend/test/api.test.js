import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { buildApp } from '../src/app.js'

const testUser = {
  id: '507f1f77bcf86cd799439011',
  email: 'vetniko@example.com',
  name: 'VetNiko Test',
}
const authenticatedHeaders = { cookie: 'vetniko_session=test-session' }

function createTestAuthService() {
  return {
    async createGoogleNonce() {
      return 'test-nonce'
    },
    async signInWithGoogle() {
      return { user: testUser, sessionToken: 'test-session' }
    },
    async findUserForSession(token) {
      return token === 'test-session' ? testUser : null
    },
    async signOut() {},
  }
}

async function createTestApp(context, options = {}) {
  const app = await buildApp({
    logger: false,
    authService: createTestAuthService(),
    ...options,
  })
  context.after(() => app.close())
  return app
}

test('health endpoint reports that persistence is not configured', async (context) => {
  const app = await createTestApp(context)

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

test('serves the SPA for frontend routes without masking API 404 responses', async (context) => {
  const frontendRoot = await mkdtemp(path.join(os.tmpdir(), 'vetniko-frontend-'))
  await writeFile(path.join(frontendRoot, 'index.html'), '<main>VetNiko</main>')
  const app = await createTestApp(context, { frontendRoot })
  context.after(() => rm(frontendRoot, { recursive: true, force: true }))

  const pageResponse = await app.inject({
    method: 'GET',
    url: '/mascotas',
    headers: { accept: 'text/html' },
  })
  assert.equal(pageResponse.statusCode, 200)
  assert.equal(pageResponse.body, '<main>VetNiko</main>')

  const apiResponse = await app.inject({
    method: 'GET',
    url: '/api/v1/no-existe',
    headers: { accept: 'text/html' },
  })
  assert.equal(apiResponse.statusCode, 404)
  assert.equal(apiResponse.json().error.code, 'ROUTE_NOT_FOUND')
})

test('CORS preflight allows reminder update and delete methods', async (context) => {
  const origin = 'http://localhost:5173'
  const app = await createTestApp(context, { frontendOrigin: origin })

  for (const method of ['PATCH', 'DELETE']) {
    const response = await app.inject({
      method: 'OPTIONS',
      url: '/api/v1/pets/pet-1/reminders/reminder-1',
      headers: {
        origin,
        'access-control-request-method': method,
        'access-control-request-headers': 'content-type',
      },
    })

    assert.equal(response.statusCode, 204)
    assert.equal(response.headers['access-control-allow-origin'], origin)
    assert.match(response.headers['access-control-allow-methods'], new RegExp(method))
  }
})

test('pet endpoint rejects invalid species before reaching persistence', async (context) => {
  const app = await createTestApp(context)

  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/pets',
    headers: authenticatedHeaders,
    payload: {
      name: 'Niko',
      species: 'dragón',
    },
  })

  assert.equal(response.statusCode, 400)
  assert.equal(response.json().error.code, 'VALIDATION_ERROR')
})

test('pet endpoint rejects names containing only spaces', async (context) => {
  const app = await createTestApp(context)

  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/pets',
    headers: authenticatedHeaders,
    payload: {
      name: '   ',
      species: 'gato',
    },
  })

  assert.equal(response.statusCode, 400)
  assert.equal(response.json().error.code, 'VALIDATION_ERROR')
})

test('valid pet payload reports unavailable persistence explicitly', async (context) => {
  const app = await createTestApp(context)

  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/pets',
    headers: authenticatedHeaders,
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
  const app = await createTestApp(context)

  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/pets/pet-1/reminders',
    headers: authenticatedHeaders,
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
  const app = await createTestApp(context)

  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/pets/pet-1/reminders',
    headers: authenticatedHeaders,
    payload: {
      title: 'Vacuna',
      type: 'Vacuna',
      date: '2026-02-31',
    },
  })

  assert.equal(response.statusCode, 400)
  assert.equal(response.json().error.code, 'VALIDATION_ERROR')
})

test('pet endpoints require a valid authenticated session', async (context) => {
  const app = await buildApp({ logger: false })
  context.after(() => app.close())

  const response = await app.inject({
    method: 'GET',
    url: '/api/v1/pets',
  })

  assert.equal(response.statusCode, 401)
  assert.equal(response.json().error.code, 'AUTHENTICATION_REQUIRED')
})

test('Google sign-in creates an HttpOnly session cookie and logout clears it', async (context) => {
  const app = await createTestApp(context)

  const nonceResponse = await app.inject({
    method: 'GET',
    url: '/api/v1/auth/google/nonce',
  })

  assert.equal(nonceResponse.statusCode, 200)
  assert.equal(nonceResponse.json().nonce, 'test-nonce')

  const signInResponse = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/google',
    payload: { credential: 'test-credential', nonce: 'test-nonce' },
  })

  assert.equal(signInResponse.statusCode, 200)
  assert.match(signInResponse.headers['set-cookie'], /HttpOnly/i)
  assert.equal(signInResponse.json().user.id, testUser.id)

  const sessionCookie = signInResponse.headers['set-cookie'].split(';')[0]
  const currentUserResponse = await app.inject({
    method: 'GET',
    url: '/api/v1/auth/me',
    headers: { cookie: sessionCookie },
  })

  assert.equal(currentUserResponse.statusCode, 200)
  assert.equal(currentUserResponse.json().user.email, testUser.email)

  const signOutResponse = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/logout',
    headers: { cookie: sessionCookie },
  })

  assert.equal(signOutResponse.statusCode, 204)
  assert.match(signOutResponse.headers['set-cookie'], /Max-Age=0/i)
})
