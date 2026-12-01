import { buildApp } from './app.js'

const host = process.env.HOST ?? '127.0.0.1'
const port = Number(process.env.PORT ?? 3000)

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT debe ser un número entero entre 1 y 65535.')
}

const app = await buildApp()

try {
  await app.listen({ host, port })
} catch (error) {
  app.log.error(error)
  await app.close()
  process.exitCode = 1
}
