import { MongoClient } from 'mongodb'
import {
  petsCollectionDefinition,
  remindersCollectionDefinition,
  googleAuthChallengesCollectionDefinition,
  sessionsCollectionDefinition,
  usersCollectionDefinition,
} from './collection-definitions.js'

export class MongoDatabase {
  #client
  #database

  constructor(uri, databaseName) {
    if (!uri) {
      throw new Error('MONGODB_URI no está configurada en backend/.env.')
    }

    this.#client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    })
    this.#database = this.#client.db(databaseName)
  }

  get database() {
    return this.#database
  }

  get client() {
    return this.#client
  }

  async connect() {
    await this.#client.connect()
    await this.#client.db(this.#database.databaseName).command({ ping: 1 })
    await this.#ensureCollection('pets', petsCollectionDefinition)
    await this.#ensureCollection('reminders', remindersCollectionDefinition)
    await this.#ensureCollection('users', usersCollectionDefinition)
    await this.#ensureCollection('sessions', sessionsCollectionDefinition)
    await this.#ensureCollection(
      'googleAuthChallenges',
      googleAuthChallengesCollectionDefinition,
    )
    await this.#database.collection('pets').createIndex({ ownerId: 1, createdAt: 1 })
    await this.#database.collection('reminders').createIndex({ petId: 1, date: 1 })
    await this.#database.collection('users').createIndex({ googleId: 1 }, { unique: true })
    await this.#database.collection('users').createIndex({ email: 1 }, { unique: true })
    await this.#database.collection('sessions').createIndex({ tokenHash: 1 }, { unique: true })
    await this.#database.collection('sessions').createIndex(
      { expiresAt: 1 },
      { expireAfterSeconds: 0 },
    )
    await this.#database.collection('googleAuthChallenges').createIndex(
      { nonceHash: 1 },
      { unique: true },
    )
    await this.#database.collection('googleAuthChallenges').createIndex(
      { expiresAt: 1 },
      { expireAfterSeconds: 0 },
    )
    await this.#database.collection('pets').createIndex(
      { migrationKey: 1 },
      { unique: true, sparse: true },
    )
    await this.#database.collection('reminders').createIndex(
      { migrationKey: 1 },
      { unique: true, sparse: true },
    )
  }

  async close() {
    await this.#client.close()
  }

  async #ensureCollection(name, definition) {
    const collectionExists = await this.#database
      .listCollections({ name }, { nameOnly: true })
      .hasNext()

    if (!collectionExists) {
      await this.#database.createCollection(name, definition)
    }
  }
}
