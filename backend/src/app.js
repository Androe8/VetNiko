import cors from '@fastify/cors'
import Fastify from 'fastify'
import { ApiError, PersistenceNotConfiguredError } from './errors/api-error.js'
import petRoutes from './routes/pet-routes.js'
import { UnconfiguredPetRepository } from './repositories/unconfigured-pet-repository.js'
import { MongoPetRepository } from './repositories/mongo-pet-repository.js'
import { PetService } from './services/pet-service.js'
import { environment } from './config/environment.js'

export async function buildApp({
  logger = true,
  petRepository = new UnconfiguredPetRepository(),
  frontendOrigin = environment.frontendOrigin,
} = {}) {
  const app = Fastify({ logger })
  const petService = new PetService(petRepository)

  await app.register(cors, { origin: frontendOrigin })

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

  await app.register(petRoutes, {
    prefix: '/api/v1/pets',
    petService,
  })

  app.setNotFoundHandler((request, reply) => reply.code(404).send({
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `No existe la ruta ${request.method} ${request.url}.`,
    },
  }))

  return app
}

export { PersistenceNotConfiguredError }
