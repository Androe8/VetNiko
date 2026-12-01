import dotenv from 'dotenv'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
dotenv.config({ path: resolve(backendDirectory, '.env') })

const port = Number(process.env.PORT ?? 3000)
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT debe ser un número entero entre 1 y 65535.')
}

export const environment = Object.freeze({
  host: process.env.HOST ?? '127.0.0.1',
  port,
  frontendOrigin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI ?? '',
  mongodbDatabase: process.env.MONGODB_DATABASE ?? 'vetniko_dev',
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? '',
  initialOwnerEmail: process.env.INITIAL_OWNER_EMAIL?.trim().toLowerCase() ?? '',
})
