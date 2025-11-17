export type UserPreferences = {
  darkMode?: boolean
  fontSize?: 'sm' | 'md' | 'lg'
  language?: string
}

const FONT_SIZE_MAP: Record<'sm' | 'md' | 'lg', string> = {
  sm: '14px',
  md: '16px',
  lg: '18px',
}

export function applyUserPreferences(preferences?: UserPreferences | null) {
  if (typeof window === 'undefined') return

  const root = document.documentElement
  const body = document.body

  const darkMode = preferences?.darkMode !== undefined ? !!preferences.darkMode : true

  body.classList.toggle('tz-dark', darkMode)
  body.classList.toggle('tz-light', !darkMode)
  root.setAttribute('data-theme', darkMode ? 'dark' : 'light')

  const fontPref = preferences?.fontSize && FONT_SIZE_MAP[preferences.fontSize] ? preferences.fontSize : 'md'
  const fontSize = FONT_SIZE_MAP[fontPref]

  root.style.setProperty('--tz-font-size', fontSize)
  root.style.fontSize = fontSize

  const language = preferences?.language || 'vi'
  root.lang = language

  try {
    localStorage.setItem('tz-language', language)
    localStorage.setItem('tz-preferences', JSON.stringify(preferences || {}))
  } catch (err) {
    console.warn('[Preferences] Unable to persist preferences locally:', err)
  }
}
