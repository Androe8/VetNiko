import assert from 'node:assert/strict'
import test from 'node:test'
import { ObjectId } from 'mongodb'
import { MongoPetRepository } from '../src/repositories/mongo-pet-repository.js'

function createRepositoryWithPets(pets) {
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
      return name === 'pets' ? petCollection : {}
    },
  }
  return new MongoPetRepository({ database, client: {} })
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
  const repository = createRepositoryWithPets([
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
  const repository = createRepositoryWithPets([pet])

  await assert.rejects(
    repository.findPetById(pet._id.toString(), otherOwnerId.toString()),
    (error) => error.statusCode === 404 && error.code === 'PET_NOT_FOUND',
  )
})
