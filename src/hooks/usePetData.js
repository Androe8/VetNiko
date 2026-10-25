import { useRef, useState } from 'react'

const STORAGE_KEY = 'vetniko:pet-data:v1'

const emptyData = {
  pets: [],
  selectedPetId: null,
}

function containsOnlyDigits(value) {
  return [...value].every((character) => character >= '0' && character <= '9')
}

function isDateValue(value) {
  if (typeof value !== 'string' || value.length !== 10) return false

  const dateParts = value.split('-')
  if (dateParts.length !== 3) return false

  const [yearText, monthText, dayText] = dateParts
  if (
    yearText.length !== 4 ||
    monthText.length !== 2 ||
    dayText.length !== 2 ||
    !dateParts.every(containsOnlyDigits)
  ) return false

  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return false

  const parsedDate = new Date(0)
  parsedDate.setFullYear(year, month - 1, day)

  return parsedDate.getFullYear() === year &&
    parsedDate.getMonth() === month - 1 &&
    parsedDate.getDate() === day
}

function isPet(value) {
  return value !== null &&
    typeof value === 'object' &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    ['perro', 'gato', 'otro'].includes(value.species) &&
    typeof value.breed === 'string' &&
    (value.birthDate === '' || isDateValue(value.birthDate)) &&
    (value.weight === null || (
      typeof value.weight === 'number' &&
      Number.isFinite(value.weight)
    ))
}

function isReminder(value) {
  return value !== null &&
    typeof value === 'object' &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.type === 'string' &&
    isDateValue(value.date) &&
    typeof value.completed === 'boolean'
}

function isMultiPetData(value) {
  return value !== null &&
    typeof value === 'object' &&
    Array.isArray(value.pets) &&
    new Set(value.pets.map((pet) => pet?.id)).size === value.pets.length &&
    value.pets.every((pet) => (
      isPet(pet) &&
      Array.isArray(pet.reminders) &&
      pet.reminders.every(isReminder)
    )) &&
    (value.selectedPetId === null ||
      value.pets.some((pet) => pet.id === value.selectedPetId))
}

function migrateSinglePetData(value) {
  if (
    value === null ||
    typeof value !== 'object' ||
    !(value.pet === null || isPet(value.pet)) ||
    !Array.isArray(value.reminders) ||
    !value.reminders.every(isReminder)
  ) return null

  const pets = value.pet
    ? [{ ...value.pet, reminders: value.reminders }]
    : []

  return {
    pets,
    selectedPetId: value.pet?.id ?? null,
  }
}

function loadData() {
  try {
    const savedValue = window.localStorage.getItem(STORAGE_KEY)
    if (!savedValue) return { data: emptyData, error: '' }

    const parsedValue = JSON.parse(savedValue)
    if (isMultiPetData(parsedValue)) return { data: parsedValue, error: '' }

    const migratedData = migrateSinglePetData(parsedValue)
    if (!migratedData) {
      return {
        data: emptyData,
        error: 'Los datos guardados no tienen un formato válido. Puedes crear nuevos perfiles en este dispositivo.',
      }
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migratedData))
      return { data: migratedData, error: '' }
    } catch {
      return {
        data: migratedData,
        error: 'Se cargaron tus datos anteriores, pero no fue posible actualizar su formato en este navegador.',
      }
    }
  } catch {
    return {
      data: emptyData,
      error: 'No fue posible leer el almacenamiento del navegador. Podrás continuar, pero los cambios podrían no conservarse.',
    }
  }
}

function usePetData() {
  const [initialState] = useState(loadData)
  const [data, setData] = useState(initialState.data)
  const dataRef = useRef(initialState.data)
  const [storageError, setStorageError] = useState(initialState.error)

  function updateData(update) {
    const nextData = typeof update === 'function' ? update(dataRef.current) : update
    dataRef.current = nextData
    setData(nextData)

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData))
      setStorageError('')
    } catch {
      setStorageError('No se pudieron guardar los cambios en este navegador. Libera espacio o revisa sus permisos.')
    }
  }

  return { data, updateData, storageError }
}

export default usePetData
