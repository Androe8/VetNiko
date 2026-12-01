export class PetService {
  constructor(petRepository) {
    this.petRepository = petRepository
  }

  listPets() {
    return this.petRepository.listPets()
  }

  findPetById(petId) {
    return this.petRepository.findPetById(petId)
  }

  createPet(petData) {
    return this.petRepository.createPet(petData)
  }

  updatePet(petId, petData) {
    return this.petRepository.updatePet(petId, petData)
  }

  deletePet(petId) {
    return this.petRepository.deletePet(petId)
  }

  listReminders(petId) {
    return this.petRepository.listReminders(petId)
  }

  createReminder(petId, reminderData) {
    return this.petRepository.createReminder(petId, reminderData)
  }

  updateReminder(petId, reminderId, reminderData) {
    return this.petRepository.updateReminder(petId, reminderId, reminderData)
  }

  deleteReminder(petId, reminderId) {
    return this.petRepository.deleteReminder(petId, reminderId)
  }
}
