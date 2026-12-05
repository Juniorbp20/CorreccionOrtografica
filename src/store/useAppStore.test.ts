import { beforeEach, describe, expect, it } from 'vitest'
import { makeBackup, parseBackup, STORAGE_KEY, useAppStore } from './useAppStore'

beforeEach(() => {
  localStorage.clear()
  useAppStore.setState({ lang: null, profiles: [], activeProfileId: null })
})

describe('perfiles', () => {
  it('crea un perfil con el idioma elegido y lo guarda en el dispositivo', () => {
    const s = useAppStore.getState()
    s.setLang('fr')
    const p = s.createProfile({ name: '  Ana ', avatar: '🦊', ageGroup: 'kid' })
    expect(p.name).toBe('Ana')
    expect(p.lang).toBe('fr')
    expect(useAppStore.getState().activeProfileId).toBe(p.id)

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(saved.state.profiles[0].name).toBe('Ana')
    expect(saved.version).toBe(2)
  })

  it('cambiar de idioma cambia el del perfil activo y elegir perfil restaura su idioma', () => {
    const s = useAppStore.getState()
    s.setLang('es')
    const a = s.createProfile({ name: 'A', avatar: '🦊', ageGroup: 'kid' })
    s.setLang('en')
    s.selectProfile(null)
    s.setLang('pt')
    const b = s.createProfile({ name: 'B', avatar: '🐼', ageGroup: 'adult' })
    s.selectProfile(a.id)
    expect(useAppStore.getState().lang).toBe('en')
    s.selectProfile(b.id)
    expect(useAppStore.getState().lang).toBe('pt')
  })

  it('borrar el perfil activo vuelve a la selección', () => {
    const s = useAppStore.getState()
    const p = s.createProfile({ name: 'A', avatar: '🦊', ageGroup: 'kid' })
    s.deleteProfile(p.id)
    expect(useAppStore.getState().profiles).toHaveLength(0)
    expect(useAppStore.getState().activeProfileId).toBeNull()
  })
})

describe('copia de seguridad', () => {
  it('exporta e importa sin perder datos', () => {
    const s = useAppStore.getState()
    s.setLang('es')
    s.createProfile({ name: 'Ana', avatar: '🦊', ageGroup: 'kid' })
    const { lang, profiles, activeProfileId } = useAppStore.getState()
    const text = JSON.stringify(makeBackup({ lang, profiles, activeProfileId }))
    expect(parseBackup(text)).toEqual({ lang, profiles, activeProfileId })
  })

  it('rechaza archivos que no son copias', () => {
    expect(() => parseBackup('no es json')).toThrow('invalid')
    expect(() => parseBackup('{"app":"otra"}')).toThrow('invalid')
  })

  it('rechaza copias de una versión más nueva', () => {
    expect(() => parseBackup('{"app":"ortografia","version":99,"data":{}}')).toThrow('newer')
  })

  it('descarta perfiles dañados y completa campos que falten', () => {
    const text = JSON.stringify({
      app: 'ortografia',
      version: 1,
      data: {
        lang: 'xx',
        activeProfileId: 'roto',
        profiles: [
          { id: '1', name: 'Ok', ageGroup: 'adult', lang: 'en', progress: { xp: 40 } },
          { id: 'roto', name: 'Mal', ageGroup: 'otro', lang: 'en', progress: {} },
        ],
      },
    })
    const d = parseBackup(text)
    expect(d.lang).toBeNull()
    expect(d.activeProfileId).toBeNull()
    expect(d.profiles).toHaveLength(1)
    expect(d.profiles[0].progress.xp).toBe(40)
    expect(d.profiles[0].progress.dailyGoal).toBe(10)
  })
})
