import './App.css'
import {
  FeaturesSection,
  Footer,
  Header,
  HeroSection,
  HowItWorksSection,
  PetDashboard,
  PetRequiredDialog,
  PetSetup,
  ProblemSection,
} from './components/index.js'
import usePetData from './hooks/usePetData.js'
import { useEffect, useState } from 'react'

function App() {
  const { data, updateData, storageError } = usePetData()
  // Mantiene explícitos los tres estados principales de la aplicación.
  const [screen, setScreen] = useState('landing')
  const [petPromptOpen, setPetPromptOpen] = useState(false)
  const [workspaceTarget, setWorkspaceTarget] = useState('')
  const [editingPetId, setEditingPetId] = useState(null)
  const activePet = data.pets.find((pet) => pet.id === data.selectedPetId) ?? null

  useEffect(() => {
    if (screen !== 'workspace' || !workspaceTarget) return

    document.getElementById(workspaceTarget)?.scrollIntoView({ behavior: 'smooth' })
  }, [screen, workspaceTarget])

  function openWorkspace() {
    if (data.pets.length === 0) {
      startPetSetup()
      return
    }
    setScreen('workspace')
  }

  function startPetSetup(petId = null) {
    setEditingPetId(petId)
    setScreen('setup')
  }

  function openPetArea(target) {
    if (data.pets.length === 0) {
      setPetPromptOpen(true)
      return
    }

    if (screen === 'workspace') {
      document.getElementById(target)?.scrollIntoView({ behavior: 'smooth' })
      return
    }

    setWorkspaceTarget(target)
    setScreen('workspace')
  }

  function savePet(pet) {
    updateData((current) => {
      const existingPet = current.pets.find((item) => item.id === pet.id)
      const savedPet = { ...existingPet, ...pet, reminders: existingPet?.reminders ?? [] }
      const pets = existingPet
        ? current.pets.map((item) => item.id === pet.id ? savedPet : item)
        : [...current.pets, savedPet]

      return { ...current, pets, selectedPetId: pet.id }
    })
    setEditingPetId(null)
    setScreen('workspace')
  }

  function deletePet() {
    const remainingPets = data.pets.filter((pet) => pet.id !== activePet?.id)
    updateData({
      pets: remainingPets,
      selectedPetId: remainingPets[0]?.id ?? null,
    })
    if (remainingPets.length === 0) setScreen('landing')
  }

  function saveReminder(reminder) {
    updateData((current) => ({
      ...current,
      pets: current.pets.map((pet) => (
        pet.id === current.selectedPetId
          ? { ...pet, reminders: [...pet.reminders, reminder] }
          : pet
      )),
    }))
  }

  function updateReminder(reminderId, update) {
    updateData((current) => ({
      ...current,
      pets: current.pets.map((pet) => (
        pet.id === current.selectedPetId
          ? {
              ...pet,
              reminders: pet.reminders.map((reminder) => (
                reminder.id === reminderId ? update(reminder) : reminder
              )),
            }
          : pet
      )),
    }))
  }

  function deleteReminder(reminderId) {
    updateData((current) => ({
      ...current,
      pets: current.pets.map((pet) => (
        pet.id === current.selectedPetId
          ? {
              ...pet,
              reminders: pet.reminders.filter((reminder) => reminder.id !== reminderId),
            }
          : pet
      )),
    }))
  }

  const headerMode = screen === 'landing' ? 'landing' : screen === 'setup' ? 'setup' : 'workspace'

  function returnFromSetup() {
    setEditingPetId(null)
    setScreen(data.pets.length > 0 ? 'workspace' : 'landing')
  }

  return (
    <>
      <Header
        mode={headerMode}
        hasPet={data.pets.length > 0}
        onOpenWorkspace={openWorkspace}
        onOpenPetArea={openPetArea}
        onReturnHome={returnFromSetup}
      />
      {storageError && <p className="storage-notice" role="status">{storageError}</p>}
      <main>
        {screen === 'landing' && (
          <>
            <HeroSection onOpenWorkspace={openWorkspace} />
            <ProblemSection />
            <FeaturesSection />
            <HowItWorksSection onOpenWorkspace={openWorkspace} />
          </>
        )}
        {screen === 'setup' && (
          <PetSetup
            initialPet={data.pets.find((pet) => pet.id === editingPetId) ?? null}
            onSave={savePet}
            onCancel={() => {
              setEditingPetId(null)
              setScreen(data.pets.length > 0 ? 'workspace' : 'landing')
            }}
          />
        )}
        {screen === 'workspace' && activePet && (
          <PetDashboard
            pet={activePet}
            pets={data.pets}
            reminders={activePet.reminders}
            hasStorageError={Boolean(storageError)}
            onSelectPet={(petId) => updateData((current) => ({ ...current, selectedPetId: petId }))}
            onAddPet={() => startPetSetup()}
            onEditPet={() => startPetSetup(activePet.id)}
            onDeletePet={deletePet}
            onAddReminder={saveReminder}
            onToggleReminder={(reminderId) => updateReminder(
              reminderId,
              (reminder) => ({ ...reminder, completed: !reminder.completed }),
            )}
            onDeleteReminder={deleteReminder}
          />
        )}
        {screen === 'workspace' && !activePet && (
          <PetSetup onSave={savePet} onCancel={() => setScreen('landing')} />
        )}
      </main>
      {screen === 'landing' && <Footer />}
      {petPromptOpen && (
        <PetRequiredDialog
          onClose={() => setPetPromptOpen(false)}
          onCreateProfile={() => {
            setPetPromptOpen(false)
            startPetSetup()
          }}
        />
      )}
    </>
  )
}

export default App
