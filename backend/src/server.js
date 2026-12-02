import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildApp } from './app.js'
import { environment } from './config/environment.js'
import { MongoDatabase } from './database/mongo-database.js'
import { MongoPetRepository } from './repositories/mongo-pet-repository.js'
import { AuthService } from './services/auth-service.js'

let database
let app
const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../dist')
const frontendIndex = resolve(frontendRoot, 'index.html')

if (process.env.NODE_ENV === 'production' && !existsSync(frontendIndex)) {
  throw new Error('No se encontró dist/index.html. Ejecuta yarn build antes de iniciar el servicio.')
}

try {
  database = new MongoDatabase(environment.mongodbUri, environment.mongodbDatabase)
  await database.connect()

  app = await buildApp({
    petRepository: new MongoPetRepository(database),
    authService: new AuthService({
      mongoDatabase: database,
      googleClientId: environment.googleClientId,
      initialOwnerEmail: environment.initialOwnerEmail,
    }),
    frontendRoot: existsSync(frontendIndex) ? frontendRoot : null,
  })
  app.addHook('onClose', () => database.close())
  await app.listen({ host: environment.host, port: environment.port })

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      app.close().catch((error) => {
        app.log.error(error, 'No fue posible cerrar el servidor correctamente.')
        process.exitCode = 1
      })
    })
  }
} catch (error) {
  const errorCode = error.code ? ` (${error.code})` : ''
  if (error.code === 'EADDRINUSE') {
    console.error(
      `No fue posible iniciar VetNiko API: el puerto ${environment.port} ya está en uso. Cierra la otra instancia o configura otro puerto mediante PORT.`,
    )
  } else {
    console.error(
      `No fue posible iniciar VetNiko API con MongoDB: ${error.name}${errorCode}. Verifica MONGODB_URI y el acceso de red en Atlas.`,
    )
  }

  if (app) {
    await app.close()
  } else if (database) {
    await database.close()
  }

  process.exitCode = 1
}
