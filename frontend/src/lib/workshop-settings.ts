export type WorkshopSettings = {
  workshopName: string
  taxId: string
  email: string
  phone: string
  whatsapp: string
  street: string
  streetNumber: string
  neighborhood: string
  city: string
  state: string
  pixKey: string
  beneficiary: string
}

const initialSettings: WorkshopSettings = {
  workshopName: 'JOÃO MAZINE AUTO MECÂNICA',
  taxId: '29.538.221/0001-08 | ALEXANDRE APARECIDO ALVES',
  email: 'automecanicajoaomazine@hotmail.com',
  phone: '(43) 3524-3965',
  whatsapp: '(43) 99959-0116',
  street: 'Rua Francisco Morato',
  streetNumber: '205',
  neighborhood: 'Centro',
  city: 'Cornélio Procópio',
  state: 'PR',
  pixKey: '29.538.221/0001-08',
  beneficiary: 'Alexandre Aparecido Alves',
}

export const workshopSettingsStorageKey = 'workshop-settings'

function isWorkshopSettings(value: unknown): value is WorkshopSettings {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  return Object.keys(initialSettings).every(
    (key) => key in value && typeof Reflect.get(value, key) === 'string',
  )
}

export function loadWorkshopSettings() {
  try {
    const storedSettings = window.localStorage.getItem(
      workshopSettingsStorageKey,
    )
    if (storedSettings === null) {
      return { settings: initialSettings, feedback: '' }
    }

    const parsedSettings: unknown = JSON.parse(storedSettings)
    if (isWorkshopSettings(parsedSettings)) {
      return { settings: parsedSettings, feedback: '' }
    }
  } catch {
    return {
      settings: initialSettings,
      feedback: 'Não foi possível carregar as configurações salvas.',
    }
  }

  return {
    settings: initialSettings,
    feedback: 'Não foi possível carregar as configurações salvas.',
  }
}
