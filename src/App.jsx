import { useEffect, useState } from 'react'
import './App.css'
import {
  FeaturesSection,
  ComingSoonSection,
  Footer,
  Header,
  AuthPage,
  HeroSection,
  HowItWorksSection,
  PetDashboard,
  PetRequiredDialog,
  PetSetup,
  ProblemSection,
} from './components/index.js'
import Icon from './components/Icon.jsx'
import useAuth from './hooks/useAuth.js'
import usePetData from './hooks/usePetData.js'

function App() {
  const auth = useAuth()
  const [showAuthPage, setShowAuthPage] = useState(false)

  if (auth.isLoading || auth.error && !auth.user) {
    return (
      <main className="api-connection-state page-container">
        <div className="api-connection-card">
          <span className="brand">
            <span className="brand-mark"><Icon name="paw" size={24} /></span>
            <span>Vet<span className="brand-accent">Niko</span></span>
          </span>
          {auth.isLoading ? (
            <p role="status">Verificando tu sesión...</p>
          ) : (
            <>
              <p role="alert">{auth.error}</p>
              <button className="button" type="button" onClick={auth.retry}>Reintentar conexión</button>
            </>
          )}
        </div>
      </main>
    )
  }

  if (auth.user) {
    return (
      <AuthenticatedApp
        key={auth.user.id}
        user={auth.user}
        authError={auth.error}
        onSignOut={auth.signOut}
      />
    )
  }

  if (showAuthPage) {
    return (
      <>
        <Header
          mode="setup"
          hasPet={false}
          onReturnHome={() => setShowAuthPage(false)}
        />
        <AuthPage
          onSignIn={auth.signInWithGoogle}
          onCancel={() => setShowAuthPage(false)}
        />
      </>
    )
  }

  return <PublicLanding onRequestSignIn={() => setShowAuthPage(true)} />
}

function PublicLanding({ onRequestSignIn }) {
  return (
    <>
      <Header
        mode="landing"
        hasPet={false}
        onOpenWorkspace={onRequestSignIn}
        onOpenPetArea={onRequestSignIn}
      />
      <main>
        <HeroSection onOpenWorkspace={onRequestSignIn} />
        <ProblemSection />
        <FeaturesSection />
        <HowItWorksSection onOpenWorkspace={onRequestSignIn} />
        <ComingSoonSection />
      </main>
      <Footer />
    </>
  )
}

function AuthenticatedApp({ user, authError, onSignOut }) {
  const {
    data,
    isLoading,
    error: loadError,
    retry,
    selectPet,
    savePet: persistPet,
    deletePet: removePet,
    addReminder,
    updateReminder,
    deleteReminder,
  } = usePetData()
  const [screen, setScreen] = useState('landing')
  const [petPromptOpen, setPetPromptOpen] = useState(false)
  const [workspaceTarget, setWorkspaceTarget] = useState('')
  const [editingPetId, setEditingPetId] = useState(null)
  const [actionError, setActionError] = useState('')
  const [actionNotice, setActionNotice] = useState('')
  const activePet = data.pets.find((pet) => pet.id === data.selectedPetId) ?? null

  useEffect(() => {
    if (screen !== 'workspace' || !workspaceTarget) return
    document.getElementById(workspaceTarget)?.scrollIntoView({ behavior: 'smooth' })
  }, [screen, workspaceTarget])

  useEffect(() => {
    if (!actionNotice) return undefined

    const timeoutId = window.setTimeout(() => setActionNotice(''), 3000)
    return () => window.clearTimeout(timeoutId)
  }, [actionNotice])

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

  async function savePet(pet) {
    setActionError('')
    setActionNotice('')
    try {
      await persistPet(pet)
      setEditingPetId(null)
      setScreen('workspace')
      return true
    } catch (error) {
      setActionError(error.message)
      return false
    }
  }

  async function deletePet() {
    if (!activePet) return false

    setActionError('')
    setActionNotice('')
    try {
      await removePet(activePet.id)
      if (data.pets.length === 1) setScreen('landing')
      return true
    } catch (error) {
      setActionError(error.message)
      return false
    }
  }

  async function saveReminder(reminder) {
    if (!activePet) return false

    setActionError('')
    setActionNotice('')
    try {
      await addReminder(activePet.id, reminder)
      return true
    } catch (error) {
      setActionError(error.message)
      return false
    }
  }

  async function changeReminder(reminderId, updates) {
    if (!activePet) return

    setActionError('')
    setActionNotice('')
    try {
      await updateReminder(activePet.id, reminderId, updates)
      setActionNotice(
        updates.completed
          ? 'Cuidado marcado como completado.'
          : 'Cuidado marcado como pendiente.',
      )
    } catch (error) {
      setActionError(error.message)
    }
  }

  async function removeReminder(reminderId) {
    if (!activePet) return

    setActionError('')
    setActionNotice('')
    try {
      await deleteReminder(activePet.id, reminderId)
      setActionNotice('Recordatorio eliminado.')
    } catch (error) {
      setActionError(error.message)
    }
  }

  function returnFromSetup() {
    setEditingPetId(null)
    setScreen(data.pets.length > 0 ? 'workspace' : 'landing')
  }

  if (isLoading || loadError) {
    return (
      <main className="api-connection-state page-container">
        <div className="api-connection-card">
          <span className="brand">
            <span className="brand-mark"><Icon name="paw" size={24} /></span>
            <span>Vet<span className="brand-accent">Niko</span></span>
          </span>
          {isLoading ? (
            <p role="status">Conectando con VetNiko y cargando tus mascotas...</p>
          ) : (
            <>
              <p role="alert">{loadError}</p>
              <button className="button" type="button" onClick={retry}>Reintentar conexión</button>
            </>
          )}
        </div>
      </main>
    )
  }

  const headerMode = screen === 'landing' ? 'landing' : screen === 'setup' ? 'setup' : 'workspace'

  return (
    <>
      <Header
        mode={headerMode}
        hasPet={data.pets.length > 0}
        user={user}
        onLogout={onSignOut}
        onOpenWorkspace={openWorkspace}
        onOpenPetArea={openPetArea}
        onReturnHome={returnFromSetup}
      />
      {(authError || actionError) && (
        <p className="storage-notice" role="alert">{authError || actionError}</p>
      )}
      {!authError && !actionError && actionNotice && (
        <p className="storage-notice is-success" role="status">{actionNotice}</p>
      )}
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
            onCancel={returnFromSetup}
          />
        )}
        {screen === 'workspace' && activePet && (
          <PetDashboard
            pet={activePet}
            pets={data.pets}
            reminders={activePet.reminders}
            onSelectPet={selectPet}
            onAddPet={() => startPetSetup()}
            onEditPet={() => startPetSetup(activePet.id)}
            onDeletePet={deletePet}
            onAddReminder={saveReminder}
            onToggleReminder={(reminderId, completed) => (
              changeReminder(reminderId, { completed })
            )}
            onDeleteReminder={removeReminder}
          />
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
