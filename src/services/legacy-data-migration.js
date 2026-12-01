import { petApi } from './pet-api.js'

const LEGACY_DATA_KEY = 'vetniko:pet-data:v1'
const MIGRATION_STATUS_KEY = 'vetniko:atlas-migration:v1'
const MIGRATION_COMPLETE = 'complete'

function isLegacyReminder(reminder) {
  return reminder !== null &&
    typeof reminder === 'object' &&
    typeof reminder.id === 'string' &&
    typeof reminder.title === 'string' &&
    typeof reminder.type === 'string' &&
    typeof reminder.date === 'string' &&
    typeof reminder.completed === 'boolean'
}

function isLegacyPet(pet) {
  return pet !== null &&
    typeof pet === 'object' &&
    typeof pet.id === 'string' &&
    typeof pet.name === 'string' &&
    typeof pet.species === 'string' &&
    typeof pet.breed === 'string' &&
    typeof pet.birthDate === 'string' &&
    (pet.weight === null || typeof pet.weight === 'number') &&
    Array.isArray(pet.reminders) &&
    pet.reminders.every(isLegacyReminder)
}

function readLegacyData() {
  const storedValue = window.localStorage.getItem(LEGACY_DATA_KEY)
  if (!storedValue) return null

  const parsedValue = JSON.parse(storedValue)
  if (
    parsedValue !== null &&
    typeof parsedValue === 'object' &&
    Array.isArray(parsedValue.pets) &&
    parsedValue.pets.every(isLegacyPet) &&
    (parsedValue.selectedPetId === null ||
      parsedValue.pets.some((pet) => pet.id === parsedValue.selectedPetId))
  ) {
    return parsedValue
  }

  if (
    parsedValue !== null &&
    typeof parsedValue === 'object' &&
    (parsedValue.pet === null || isLegacyPet({ ...parsedValue.pet, reminders: parsedValue.reminders })) &&
    Array.isArray(parsedValue.reminders) &&
    parsedValue.reminders.every(isLegacyReminder)
  ) {
    const pets = parsedValue.pet
      ? [{ ...parsedValue.pet, reminders: parsedValue.reminders }]
      : []
    return { pets, selectedPetId: parsedValue.pet?.id ?? null }
  }

  throw new Error('Los datos locales existentes tienen un formato inválido; no se modificaron.')
}

export async function migrateLegacyData() {
  if (window.localStorage.getItem(MIGRATION_STATUS_KEY) === MIGRATION_COMPLETE) {
    return { selectedPetId: null }
  }

  const legacyData = readLegacyData()

  if (!legacyData || legacyData.pets.length === 0) {
    window.localStorage.setItem(MIGRATION_STATUS_KEY, MIGRATION_COMPLETE)
    return { selectedPetId: null }
  }

  const migratedPets = []
  const migratedIds = new Map()

  for (const legacyPet of legacyData.pets) {
    const { id: legacyPetId, reminders, ...petFields } = legacyPet
    const savedPet = await petApi.createPet({
      ...petFields,
      migrationKey: `legacy-pet:${legacyPetId}`,
    })
    const savedReminders = []

    for (const legacyReminder of reminders) {
      const { id: legacyReminderId, ...reminderFields } = legacyReminder
      const savedReminder = await petApi.createReminder(savedPet.id, {
        ...reminderFields,
        migrationKey: `legacy-reminder:${legacyPetId}:${legacyReminderId}`,
      })
      savedReminders.push(savedReminder)
    }

    migratedPets.push({ ...savedPet, reminders: savedReminders })
    migratedIds.set(legacyPetId, savedPet.id)
  }

  const migratedSelection = migratedIds.get(legacyData.selectedPetId) ?? migratedPets[0]?.id

  window.localStorage.setItem(MIGRATION_STATUS_KEY, MIGRATION_COMPLETE)

  return { selectedPetId: migratedSelection ?? null }
}
