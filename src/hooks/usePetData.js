import { useCallback, useEffect, useRef, useState } from 'react'
import { migrateLegacyData } from '../services/legacy-data-migration.js'
import { petApi } from '../services/pet-api.js'

const emptyData = {
  pets: [],
  selectedPetId: null,
}

function usePetData() {
  const [data, setData] = useState(emptyData)
  const dataRef = useRef(emptyData)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  const updateData = useCallback((update) => {
    const nextData = typeof update === 'function' ? update(dataRef.current) : update
    dataRef.current = nextData
    setData(nextData)
  }, [])

  useEffect(() => {
    let isCurrent = true

    async function loadPetData() {
      try {
        const migration = await migrateLegacyData()
        const pets = await petApi.listPets()
        const petsWithReminders = await Promise.all(pets.map(async (pet) => ({
          ...pet,
          reminders: await petApi.listReminders(pet.id),
        })))
        const selectedPetId = petsWithReminders.some(
          (pet) => pet.id === migration.selectedPetId,
        )
          ? migration.selectedPetId
          : petsWithReminders[0]?.id ?? null

        if (isCurrent) {
          updateData({ pets: petsWithReminders, selectedPetId })
          setError('')
        }
      } catch (loadError) {
        if (isCurrent) {
          setError(loadError.message || 'No se pudieron cargar los datos de tus mascotas.')
        }
      } finally {
        if (isCurrent) setIsLoading(false)
      }
    }

    loadPetData()
    return () => {
      isCurrent = false
    }
  }, [retryCount, updateData])

  function retry() {
    setError('')
    setIsLoading(true)
    setRetryCount((current) => current + 1)
  }

  function selectPet(petId) {
    updateData((current) => ({ ...current, selectedPetId: petId }))
  }

  async function savePet(petData) {
    const existingPet = dataRef.current.pets.find((pet) => pet.id === petData.id)
    const { id, ...fields } = petData
    const savedPet = existingPet
      ? await petApi.updatePet(id, fields)
      : await petApi.createPet(fields)

    updateData((current) => {
      const pet = { ...savedPet, reminders: existingPet?.reminders ?? [] }
      const pets = existingPet
        ? current.pets.map((item) => item.id === savedPet.id ? pet : item)
        : [...current.pets, pet]

      return { pets, selectedPetId: savedPet.id }
    })

    return savedPet
  }

  async function deletePet(petId) {
    await petApi.deletePet(petId)
    updateData((current) => {
      const pets = current.pets.filter((pet) => pet.id !== petId)
      return {
        pets,
        selectedPetId: pets[0]?.id ?? null,
      }
    })
  }

  async function addReminder(petId, reminderData) {
    const savedReminder = await petApi.createReminder(petId, {
      title: reminderData.title,
      type: reminderData.type,
      date: reminderData.date,
    })

    updateData((current) => ({
      ...current,
      pets: current.pets.map((pet) => (
        pet.id === petId
          ? { ...pet, reminders: [...pet.reminders, savedReminder] }
          : pet
      )),
    }))

    return savedReminder
  }

  async function updateReminder(petId, reminderId, updates) {
    const savedReminder = await petApi.updateReminder(petId, reminderId, updates)

    updateData((current) => ({
      ...current,
      pets: current.pets.map((pet) => (
        pet.id === petId
          ? {
              ...pet,
              reminders: pet.reminders.map((reminder) => (
                reminder.id === reminderId ? savedReminder : reminder
              )),
            }
          : pet
      )),
    }))

    return savedReminder
  }

  async function deleteReminder(petId, reminderId) {
    await petApi.deleteReminder(petId, reminderId)
    updateData((current) => ({
      ...current,
      pets: current.pets.map((pet) => (
        pet.id === petId
          ? {
              ...pet,
              reminders: pet.reminders.filter((reminder) => reminder.id !== reminderId),
            }
          : pet
      )),
    }))
  }

  return {
    data,
    isLoading,
    error,
    retry,
    selectPet,
    savePet,
    deletePet,
    addReminder,
    updateReminder,
    deleteReminder,
  }
}

export default usePetData
