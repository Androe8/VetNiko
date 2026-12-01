import { createHash } from 'node:crypto'
import { ObjectId } from 'mongodb'
import { ApiError } from '../errors/api-error.js'

function scopedMigrationKey(scope, migrationKey) {
  return createHash('sha256').update(`${scope}:${migrationKey}`).digest('hex')
}

function toPetResponse(document) {
  return {
    id: document._id.toString(),
    name: document.name,
    species: document.species,
    breed: document.breed,
    birthDate: document.birthDate,
    weight: document.weight,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  }
}

function toReminderResponse(document) {
  return {
    id: document._id.toString(),
    petId: document.petId.toString(),
    title: document.title,
    type: document.type,
    date: document.date.toISOString().slice(0, 10),
    completed: document.completed,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  }
}

export class MongoPetRepository {
  constructor(mongoDatabase) {
    this.database = mongoDatabase.database
    this.client = mongoDatabase.client
    this.pets = this.database.collection('pets')
    this.reminders = this.database.collection('reminders')
  }

  async listPets(ownerId) {
    const ownerObjectId = this.#toObjectId(ownerId, 'usuario')
    const documents = await this.pets.find({ ownerId: ownerObjectId })
      .sort({ createdAt: 1 })
      .toArray()
    return documents.map(toPetResponse)
  }

  async findPetById(petId, ownerId) {
    const document = await this.pets.findOne({
      _id: this.#toObjectId(petId),
      ownerId: this.#toObjectId(ownerId, 'usuario'),
    })
    if (!document) throw this.#petNotFound()
    return toPetResponse(document)
  }

  async createPet(ownerId, petData) {
    const ownerObjectId = this.#toObjectId(ownerId, 'usuario')
    const migrationKey = petData.migrationKey
      ? scopedMigrationKey(ownerObjectId.toString(), petData.migrationKey)
      : null
    if (petData.migrationKey) {
      const existingPet = await this.pets.findOne({
        migrationKey,
        ownerId: ownerObjectId,
      })
      if (existingPet) return toPetResponse(existingPet)
    }

    const now = new Date()
    const document = {
      ownerId: ownerObjectId,
      name: petData.name,
      species: petData.species,
      breed: petData.breed ?? '',
      birthDate: petData.birthDate ?? '',
      weight: petData.weight ?? null,
      createdAt: now,
      updatedAt: now,
      ...(migrationKey ? { migrationKey } : {}),
    }

    try {
      const result = await this.pets.insertOne(document)
      return toPetResponse({ ...document, _id: result.insertedId })
    } catch (error) {
      if (error.code !== 11000 || !migrationKey) throw error
      const existingPet = await this.pets.findOne({
        migrationKey,
        ownerId: ownerObjectId,
      })
      if (!existingPet) throw error
      return toPetResponse(existingPet)
    }
  }

  async updatePet(petId, ownerId, petData) {
    const id = this.#toObjectId(petId)
    const ownerObjectId = this.#toObjectId(ownerId, 'usuario')
    const result = await this.pets.updateOne(
      { _id: id, ownerId: ownerObjectId },
      { $set: { ...petData, updatedAt: new Date() } },
    )
    if (result.matchedCount === 0) throw this.#petNotFound()
    return this.findPetById(petId, ownerId)
  }

  async deletePet(petId, ownerId) {
    const id = this.#toObjectId(petId)
    const ownerObjectId = this.#toObjectId(ownerId, 'usuario')
    const session = this.client.startSession()

    try {
      await session.withTransaction(async () => {
        const result = await this.pets.deleteOne(
          { _id: id, ownerId: ownerObjectId },
          { session },
        )
        if (result.deletedCount === 0) throw this.#petNotFound()
        await this.reminders.deleteMany({ petId: id }, { session })
      })
    } finally {
      await session.endSession()
    }
  }

  async listReminders(petId, ownerId) {
    const id = await this.#ensurePetExists(petId, ownerId)
    const documents = await this.reminders
      .find({ petId: id })
      .sort({ date: 1, _id: 1 })
      .toArray()
    return documents.map(toReminderResponse)
  }

  async createReminder(petId, ownerId, reminderData) {
    const id = await this.#ensurePetExists(petId, ownerId)
    const migrationKey = reminderData.migrationKey
      ? scopedMigrationKey(`${ownerId}:${id.toString()}`, reminderData.migrationKey)
      : null

    if (reminderData.migrationKey) {
      const existingReminder = await this.reminders.findOne({
        migrationKey,
        petId: id,
      })
      if (existingReminder) return toReminderResponse(existingReminder)
    }

    const now = new Date()
    const document = {
      petId: id,
      title: reminderData.title,
      type: reminderData.type,
      date: new Date(`${reminderData.date}T00:00:00.000Z`),
      completed: reminderData.completed ?? false,
      createdAt: now,
      updatedAt: now,
      ...(migrationKey ? { migrationKey } : {}),
    }

    try {
      const result = await this.reminders.insertOne(document)
      return toReminderResponse({ ...document, _id: result.insertedId })
    } catch (error) {
      if (error.code !== 11000 || !migrationKey) throw error
      const existingReminder = await this.reminders.findOne({
        migrationKey,
        petId: id,
      })
      if (!existingReminder) throw error
      return toReminderResponse(existingReminder)
    }
  }

  async updateReminder(petId, ownerId, reminderId, reminderData) {
    const petObjectId = await this.#ensurePetExists(petId, ownerId)
    const reminderObjectId = this.#toObjectId(reminderId, 'recordatorio')

    const updates = { ...reminderData, updatedAt: new Date() }
    if (reminderData.date) {
      updates.date = new Date(`${reminderData.date}T00:00:00.000Z`)
    }

    const result = await this.reminders.updateOne(
      { _id: reminderObjectId, petId: petObjectId },
      { $set: updates },
    )
    if (result.matchedCount === 0) throw this.#reminderNotFound()

    const document = await this.reminders.findOne({ _id: reminderObjectId, petId: petObjectId })
    return toReminderResponse(document)
  }

  async deleteReminder(petId, ownerId, reminderId) {
    const petObjectId = await this.#ensurePetExists(petId, ownerId)
    const reminderObjectId = this.#toObjectId(reminderId, 'recordatorio')

    const result = await this.reminders.deleteOne({
      _id: reminderObjectId,
      petId: petObjectId,
    })
    if (result.deletedCount === 0) throw this.#reminderNotFound()
  }

  async #ensurePetExists(petId, ownerId) {
    const petObjectId = this.#toObjectId(petId, 'mascota')
    const ownerObjectId = this.#toObjectId(ownerId, 'usuario')
    const petExists = await this.pets.findOne(
      { _id: petObjectId, ownerId: ownerObjectId },
      { projection: { _id: 1 } },
    )
    if (!petExists) throw this.#petNotFound()
    return petObjectId
  }

  #toObjectId(value, resource = 'mascota') {
    if (!ObjectId.isValid(value) || new ObjectId(value).toString() !== value.toLowerCase()) {
      throw new ApiError(400, 'INVALID_ID', `El identificador de ${resource} no es válido.`)
    }
    return new ObjectId(value)
  }

  #petNotFound() {
    return new ApiError(404, 'PET_NOT_FOUND', 'No se encontró la mascota solicitada.')
  }

  #reminderNotFound() {
    return new ApiError(404, 'REMINDER_NOT_FOUND', 'No se encontró el recordatorio solicitado.')
  }
}
