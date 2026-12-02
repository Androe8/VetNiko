import cors from '@fastify/cors'
import cookie from '@fastify/cookie'
import fastifyStatic from '@fastify/static'
import Fastify from 'fastify'
import { ApiError, PersistenceNotConfiguredError } from './errors/api-error.js'
import authRoutes from './routes/auth-routes.js'
import petRoutes from './routes/pet-routes.js'
import { UnconfiguredPetRepository } from './repositories/unconfigured-pet-repository.js'
import { MongoPetRepository } from './repositories/mongo-pet-repository.js'
import { PetService } from './services/pet-service.js'
import { environment } from './config/environment.js'

export async function buildApp({
  logger = true,
  petRepository = new UnconfiguredPetRepository(),
  authService = null,
  frontendOrigin = environment.frontendOrigin,
  frontendRoot = null,
  secureCookies = process.env.NODE_ENV === 'production',
} = {}) {
  const app = Fastify({ logger })
  const petService = new PetService(petRepository)
  const authenticationService = authService ?? {
    async createGoogleNonce() {
      throw new ApiError(
        503,
        'GOOGLE_AUTH_NOT_CONFIGURED',
        'El inicio de sesión con Google todavía no está configurado.',
      )
    },
    async signInWithGoogle() {
      throw new ApiError(
        503,
        'GOOGLE_AUTH_NOT_CONFIGURED',
        'El inicio de sesión con Google todavía no está configurado.',
      )
    },
    async findUserForSession() {
      return null
    },
    async signOut() {},
  }

  app.decorateRequest('user', null)
  app.decorate('authenticate', async (request) => {
    const user = await authenticationService.findUserForSession(
      request.cookies?.vetniko_session,
    )
    if (!user) {
      throw new ApiError(401, 'AUTHENTICATION_REQUIRED', 'Inicia sesión para continuar.')
    }
    request.user = user
  })

  await app.register(cors, {
    origin: frontendOrigin,
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PATCH', 'DELETE'],
  })
  await app.register(cookie)
  if (frontendRoot) {
    await app.register(fastifyStatic, {
      root: frontendRoot,
      wildcard: false,
    })
  }

  app.addHook('onRequest', async (request) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return

    const requestOrigin = request.headers.origin
    if (requestOrigin && requestOrigin !== frontendOrigin) {
      throw new ApiError(403, 'ORIGIN_NOT_ALLOWED', 'El origen de la solicitud no está permitido.')
    }
  })

  app.setErrorHandler((error, request, reply) => {
    if (error.validation) {
      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'La solicitud contiene datos inválidos.',
          details: error.validation.map((item) => ({
            field: item.instancePath || item.params?.missingProperty || 'request',
            message: item.message,
          })),
        },
      })
    }

    if (error instanceof ApiError) {
      return reply.code(error.statusCode).send({
        error: {
          code: error.code,
          message: error.message,
        },
      })
    }

    request.log.error(error)
    return reply.code(500).send({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Ocurrió un error interno al procesar la solicitud.',
      },
    })
  })

  app.get('/api/v1/health', async () => ({
    status: 'ok',
    service: 'vetniko-api',
    persistence: {
      configured: !(petRepository instanceof UnconfiguredPetRepository),
      provider: petRepository instanceof UnconfiguredPetRepository
        ? 'not-configured'
        : petRepository instanceof MongoPetRepository
          ? 'mongodb'
          : 'custom',
    },
  }))

  await app.register(authRoutes, {
    prefix: '/api/v1/auth',
    authService: authenticationService,
    secureCookies,
  })

  await app.register(petRoutes, {
    prefix: '/api/v1/pets',
    petService,
  })

  app.setNotFoundHandler((request, reply) => {
    if (
      frontendRoot &&
      request.method === 'GET' &&
      request.headers.accept?.includes('text/html') &&
      !request.url.startsWith('/api/')
    ) {
      return reply.type('text/html').sendFile('index.html')
    }

    return reply.code(404).send({
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: `No existe la ruta ${request.method} ${request.url}.`,
      },
    })
  })

  return app
}

export { PersistenceNotConfiguredError }
