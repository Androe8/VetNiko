import { buildApp } from './app.js'
import { environment } from './config/environment.js'
import { MongoDatabase } from './database/mongo-database.js'
import { MongoPetRepository } from './repositories/mongo-pet-repository.js'

let database
let app

try {
  database = new MongoDatabase(environment.mongodbUri, environment.mongodbDatabase)
  await database.connect()

  app = await buildApp({
    petRepository: new MongoPetRepository(database),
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
  console.error(
    `No fue posible iniciar VetNiko API con MongoDB: ${error.name}${errorCode}. Verifica MONGODB_URI y el acceso de red en Atlas.`,
  )

  if (app) {
    await app.close()
  } else if (database) {
    await database.close()
  }

  process.exitCode = 1
}
