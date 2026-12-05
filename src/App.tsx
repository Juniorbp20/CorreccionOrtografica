import { useEffect, useState } from 'react'
import { useActiveProfile, useAppStore } from './store/useAppStore'
import { LanguageScreen } from './screens/LanguageScreen'
import { CreateProfileScreen } from './screens/CreateProfileScreen'
import { ProfilePickerScreen } from './screens/ProfilePickerScreen'
import { HomeScreen } from './screens/HomeScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { PracticeScreen } from './screens/PracticeScreen'

type View = 'home' | 'settings' | 'create' | 'practice'

export default function App() {
  const lang = useAppStore((s) => s.lang)
  const hasProfiles = useAppStore((s) => s.profiles.length > 0)
  const profile = useActiveProfile()
  const [view, setView] = useState<View>('home')

  // Al cambiar de perfil (o quedarse sin perfil) siempre se vuelve al inicio.
  const profileId = profile?.id ?? null
  const [lastProfileId, setLastProfileId] = useState(profileId)
  if (profileId !== lastProfileId) {
    setLastProfileId(profileId)
    if (view === 'settings' || view === 'practice') setView('home')
  }

  useEffect(() => {
    document.documentElement.lang = lang ?? 'es'
  }, [lang])

  let screen
  if (!lang) {
    screen = <LanguageScreen />
  } else if (!hasProfiles || view === 'create') {
    screen = (
      <CreateProfileScreen
        onDone={() => setView('home')}
        onCancel={hasProfiles ? () => setView('home') : undefined}
      />
    )
  } else if (!profile) {
    screen = <ProfilePickerScreen onAdd={() => setView('create')} />
  } else if (view === 'practice') {
    screen = <PracticeScreen key={profile.lang} profile={profile} onExit={() => setView('home')} />
  } else if (view === 'settings') {
    screen = <SettingsScreen profile={profile} onBack={() => setView('home')} />
  } else {
    screen = (
      <HomeScreen profile={profile} onSettings={() => setView('settings')} onPractice={() => setView('practice')} />
    )
  }

  return <main className="app">{screen}</main>
}
