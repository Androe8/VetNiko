import { ObjectId } from 'mongodb'
import { ApiError } from '../errors/api-error.js'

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

  async listPets() {
    const documents = await this.pets.find().sort({ createdAt: 1 }).toArray()
    return documents.map(toPetResponse)
  }

  async findPetById(petId) {
    const document = await this.pets.findOne({ _id: this.#toObjectId(petId) })
    if (!document) throw this.#petNotFound()
    return toPetResponse(document)
  }

  async createPet(petData) {
    if (petData.migrationKey) {
      const existingPet = await this.pets.findOne({ migrationKey: petData.migrationKey })
      if (existingPet) return toPetResponse(existingPet)
    }

    const now = new Date()
    const document = {
      name: petData.name,
      species: petData.species,
      breed: petData.breed ?? '',
      birthDate: petData.birthDate ?? '',
      weight: petData.weight ?? null,
      createdAt: now,
      updatedAt: now,
      ...(petData.migrationKey ? { migrationKey: petData.migrationKey } : {}),
    }

    try {
      const result = await this.pets.insertOne(document)
      return toPetResponse({ ...document, _id: result.insertedId })
    } catch (error) {
      if (error.code !== 11000 || !petData.migrationKey) throw error
      const existingPet = await this.pets.findOne({ migrationKey: petData.migrationKey })
      if (!existingPet) throw error
      return toPetResponse(existingPet)
    }
  }

  async updatePet(petId, petData) {
    const id = this.#toObjectId(petId)
    const result = await this.pets.updateOne(
      { _id: id },
      { $set: { ...petData, updatedAt: new Date() } },
    )
    if (result.matchedCount === 0) throw this.#petNotFound()
    return this.findPetById(petId)
  }

  async deletePet(petId) {
    const id = this.#toObjectId(petId)
    const session = this.client.startSession()

    try {
      await session.withTransaction(async () => {
        const result = await this.pets.deleteOne({ _id: id }, { session })
        if (result.deletedCount === 0) throw this.#petNotFound()
        await this.reminders.deleteMany({ petId: id }, { session })
      })
    } finally {
      await session.endSession()
    }
  }

  async listReminders(petId) {
    const id = this.#toObjectId(petId)
    await this.#ensurePetExists(id)
    const documents = await this.reminders
      .find({ petId: id })
      .sort({ date: 1, _id: 1 })
      .toArray()
    return documents.map(toReminderResponse)
  }

  async createReminder(petId, reminderData) {
    const id = this.#toObjectId(petId)
    await this.#ensurePetExists(id)

    if (reminderData.migrationKey) {
      const existingReminder = await this.reminders.findOne({
        migrationKey: reminderData.migrationKey,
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
      ...(reminderData.migrationKey ? { migrationKey: reminderData.migrationKey } : {}),
    }

    try {
      const result = await this.reminders.insertOne(document)
      return toReminderResponse({ ...document, _id: result.insertedId })
    } catch (error) {
      if (error.code !== 11000 || !reminderData.migrationKey) throw error
      const existingReminder = await this.reminders.findOne({
        migrationKey: reminderData.migrationKey,
        petId: id,
      })
      if (!existingReminder) throw error
      return toReminderResponse(existingReminder)
    }
  }

  async updateReminder(petId, reminderId, reminderData) {
    const petObjectId = this.#toObjectId(petId, 'mascota')
    const reminderObjectId = this.#toObjectId(reminderId, 'recordatorio')
    await this.#ensurePetExists(petObjectId)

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

  async deleteReminder(petId, reminderId) {
    const petObjectId = this.#toObjectId(petId, 'mascota')
    const reminderObjectId = this.#toObjectId(reminderId, 'recordatorio')
    await this.#ensurePetExists(petObjectId)

    const result = await this.reminders.deleteOne({
      _id: reminderObjectId,
      petId: petObjectId,
    })
    if (result.deletedCount === 0) throw this.#reminderNotFound()
  }

  async #ensurePetExists(petId) {
    const petExists = await this.pets.findOne(
      { _id: petId },
      { projection: { _id: 1 } },
    )
    if (!petExists) throw this.#petNotFound()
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
