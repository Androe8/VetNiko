import request from './api-client.js'

export const petApi = {
  listPets() {
    return request('/pets')
  },

  createPet(pet) {
    return request('/pets', {
      method: 'POST',
      body: JSON.stringify(pet),
    })
  },

  updatePet(petId, pet) {
    return request(`/pets/${encodeURIComponent(petId)}`, {
      method: 'PATCH',
      body: JSON.stringify(pet),
    })
  },

  deletePet(petId) {
    return request(`/pets/${encodeURIComponent(petId)}`, { method: 'DELETE' })
  },

  listReminders(petId) {
    return request(`/pets/${encodeURIComponent(petId)}/reminders`)
  },

  createReminder(petId, reminder) {
    return request(`/pets/${encodeURIComponent(petId)}/reminders`, {
      method: 'POST',
      body: JSON.stringify(reminder),
    })
  },

  updateReminder(petId, reminderId, updates) {
    return request(
      `/pets/${encodeURIComponent(petId)}/reminders/${encodeURIComponent(reminderId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(updates),
      },
    )
  },

  deleteReminder(petId, reminderId) {
    return request(
      `/pets/${encodeURIComponent(petId)}/reminders/${encodeURIComponent(reminderId)}`,
      { method: 'DELETE' },
    )
  },
}
