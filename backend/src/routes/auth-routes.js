import { ApiError } from '../errors/api-error.js'

const SESSION_COOKIE_NAME = 'vetniko_session'
const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60

const googleSignInSchema = {
  body: {
    type: 'object',
    required: ['credential', 'nonce'],
    additionalProperties: false,
    properties: {
      credential: { type: 'string', minLength: 1, maxLength: 8192 },
      nonce: { type: 'string', minLength: 1, maxLength: 128 },
    },
  },
}

export default async function authRoutes(app, { authService, secureCookies }) {
  app.get('/google/nonce', async (request, reply) => {
    const nonce = await authService.createGoogleNonce()
    return reply.header('Cache-Control', 'no-store').send({ nonce })
  })

  app.post('/google', { schema: googleSignInSchema }, async (request, reply) => {
    const { user, sessionToken } = await authService.signInWithGoogle(
      request.body.credential,
      request.body.nonce,
    )

    reply
      .header('Cache-Control', 'no-store')
      .setCookie(SESSION_COOKIE_NAME, sessionToken, {
        httpOnly: true,
        maxAge: SESSION_MAX_AGE_SECONDS,
        path: '/',
        sameSite: 'lax',
        secure: secureCookies,
      })

    return { user }
  })

  app.get('/me', async (request, reply) => {
    const user = await authService.findUserForSession(
      request.cookies[SESSION_COOKIE_NAME],
    )
    if (!user) {
      throw new ApiError(401, 'AUTHENTICATION_REQUIRED', 'Inicia sesión para continuar.')
    }

    return reply.header('Cache-Control', 'no-store').send({ user })
  })

  app.post('/logout', async (request, reply) => {
    await authService.signOut(request.cookies[SESSION_COOKIE_NAME])
    reply.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
      secure: secureCookies,
    })
    return reply.code(204).send()
  })
}

export { SESSION_COOKIE_NAME }
