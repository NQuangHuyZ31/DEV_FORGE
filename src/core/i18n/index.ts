import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { getStorageItem, setStorageItem } from '@/core/utils/storage'
import enCommon from './locales/en/common.json'
import enPanels from './locales/en/panels.json'
import enTools from './locales/en/tools.json'

export type AppLanguage = 'en' | 'vi'
export const LANG_STORAGE_KEY = 'devforge_lang'

function detectInitialLang(): AppLanguage {
  const saved = getStorageItem(LANG_STORAGE_KEY)
  return saved === 'vi' ? 'vi' : 'en'
}

let viLoaded = false

async function ensureViBundle(): Promise<void> {
  if (viLoaded) return
  const [viCommon, viTools, viPanels] = await Promise.all([
    import('./locales/vi/common.json'),
    import('./locales/vi/tools.json'),
    import('./locales/vi/panels.json'),
  ])
  i18n.addResourceBundle(
    'vi',
    'translation',
    { ...viCommon.default, ...viTools.default, ...viPanels.default },
    true,
    true,
  )
  viLoaded = true
}

if (!i18n.isInitialized) {
  const initialLang = detectInitialLang()

  void i18n.use(initReactI18next).init({
    resources: {
      en: { translation: { ...enCommon, ...enTools, ...enPanels } },
    },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  })

  if (initialLang === 'vi') {
    void ensureViBundle().then(() => i18n.changeLanguage('vi'))
  }

  i18n.on('languageChanged', (lng) => {
    const next: AppLanguage = lng === 'vi' ? 'vi' : 'en'
    setStorageItem(LANG_STORAGE_KEY, next)
    if (next === 'vi' && !viLoaded) {
      void ensureViBundle().then(() => i18n.changeLanguage('vi'))
    }
  })
}

export default i18n
