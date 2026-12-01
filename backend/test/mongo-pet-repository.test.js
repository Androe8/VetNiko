import assert from 'node:assert/strict'
import test from 'node:test'
import { ObjectId } from 'mongodb'
import { MongoPetRepository } from '../src/repositories/mongo-pet-repository.js'

function createRepositoryWithPets(pets, reminders = []) {
  const petCollection = {
    find(query = {}) {
      return {
        sort() {
          return this
        },
        async toArray() {
          return pets.filter((pet) => (
            !query.ownerId || pet.ownerId.equals(query.ownerId)
          ))
        },
      }
    },
    async findOne(query) {
      return pets.find((pet) => (
        pet._id.equals(query._id) &&
        (!query.ownerId || pet.ownerId.equals(query.ownerId))
      )) ?? null
    },
  }
  const database = {
    collection(name) {
      if (name === 'pets') return petCollection
      return {
        async updateOne(query, update) {
          const reminder = reminders.find((item) => (
            item._id.equals(query._id) && item.petId.equals(query.petId)
          ))
          if (!reminder) return { matchedCount: 0 }
          Object.assign(reminder, update.$set)
          return { matchedCount: 1 }
        },
        async findOne(query) {
          return reminders.find((item) => (
            item._id.equals(query._id) && item.petId.equals(query.petId)
          )) ?? null
        },
        async deleteOne(query) {
          const index = reminders.findIndex((item) => (
            item._id.equals(query._id) && item.petId.equals(query.petId)
          ))
          if (index < 0) return { deletedCount: 0 }
          reminders.splice(index, 1)
          return { deletedCount: 1 }
        },
      }
    },
  }
  return {
    repository: new MongoPetRepository({ database, client: {} }),
    reminders,
  }
}

function createPetDocument(ownerId, name) {
  return {
    _id: new ObjectId(),
    ownerId,
    name,
    species: 'perro',
    breed: '',
    birthDate: '',
    weight: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }
}

test('pet listing is scoped to the authenticated owner', async () => {
  const ownerId = new ObjectId()
  const otherOwnerId = new ObjectId()
  const { repository } = createRepositoryWithPets([
    createPetDocument(ownerId, 'Niko'),
    createPetDocument(otherOwnerId, 'Luna'),
  ])

  const pets = await repository.listPets(ownerId.toString())

  assert.deepEqual(pets.map((pet) => pet.name), ['Niko'])
})

test("a user cannot fetch another owner's pet by its ID", async () => {
  const ownerId = new ObjectId()
  const otherOwnerId = new ObjectId()
  const pet = createPetDocument(ownerId, 'Niko')
  const { repository } = createRepositoryWithPets([pet])

  await assert.rejects(
    repository.findPetById(pet._id.toString(), otherOwnerId.toString()),
    (error) => error.statusCode === 404 && error.code === 'PET_NOT_FOUND',
  )
})

test('marking a reminder completed persists its checked state', async () => {
  const ownerId = new ObjectId()
  const pet = createPetDocument(ownerId, 'Niko')
  const reminder = {
    _id: new ObjectId(),
    petId: pet._id,
    title: 'Vacuna',
    type: 'Vacuna',
    date: new Date('2026-12-10T00:00:00.000Z'),
    completed: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  }
  const { repository } = createRepositoryWithPets([pet], [reminder])

  const savedReminder = await repository.updateReminder(
    pet._id.toString(),
    ownerId.toString(),
    reminder._id.toString(),
    { completed: true },
  )

  assert.equal(savedReminder.completed, true)
})

test('deleting a reminder removes it from the owned pet agenda', async () => {
  const ownerId = new ObjectId()
  const pet = createPetDocument(ownerId, 'Niko')
  const reminder = {
    _id: new ObjectId(),
    petId: pet._id,
    title: 'Vacuna',
    type: 'Vacuna',
    date: new Date('2026-12-10T00:00:00.000Z'),
    completed: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  }
  const { repository, reminders } = createRepositoryWithPets([pet], [reminder])

  await repository.deleteReminder(
    pet._id.toString(),
    ownerId.toString(),
    reminder._id.toString(),
  )

  assert.equal(reminders.length, 0)
})
