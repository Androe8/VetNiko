import { PersistenceNotConfiguredError } from '../errors/api-error.js'

// Deliberadamente no simula persistencia: se reemplazará por el repositorio MongoDB.
export class UnconfiguredPetRepository {
  async listPets() {
    throw new PersistenceNotConfiguredError()
  }

  async findPetById() {
    throw new PersistenceNotConfiguredError()
  }

  async createPet() {
    throw new PersistenceNotConfiguredError()
  }

  async updatePet() {
    throw new PersistenceNotConfiguredError()
  }

  async deletePet() {
    throw new PersistenceNotConfiguredError()
  }

  async listReminders() {
    throw new PersistenceNotConfiguredError()
  }

  async createReminder() {
    throw new PersistenceNotConfiguredError()
  }

  async updateReminder() {
    throw new PersistenceNotConfiguredError()
  }

  async deleteReminder() {
    throw new PersistenceNotConfiguredError()
  }
}
