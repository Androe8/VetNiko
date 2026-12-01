export class PetService {
  constructor(petRepository) {
    this.petRepository = petRepository
  }

  listPets(ownerId) {
    return this.petRepository.listPets(ownerId)
  }

  findPetById(petId, ownerId) {
    return this.petRepository.findPetById(petId, ownerId)
  }

  createPet(ownerId, petData) {
    return this.petRepository.createPet(ownerId, petData)
  }

  updatePet(petId, ownerId, petData) {
    return this.petRepository.updatePet(petId, ownerId, petData)
  }

  deletePet(petId, ownerId) {
    return this.petRepository.deletePet(petId, ownerId)
  }

  listReminders(petId, ownerId) {
    return this.petRepository.listReminders(petId, ownerId)
  }

  createReminder(petId, ownerId, reminderData) {
    return this.petRepository.createReminder(petId, ownerId, reminderData)
  }

  updateReminder(petId, ownerId, reminderId, reminderData) {
    return this.petRepository.updateReminder(petId, ownerId, reminderId, reminderData)
  }

  deleteReminder(petId, ownerId, reminderId) {
    return this.petRepository.deleteReminder(petId, ownerId, reminderId)
  }
}
