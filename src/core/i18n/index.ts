import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { getStorageItem, setStorageItem } from '@/core/utils/storage'
import enCommon from './locales/en/common.json'
import enPanels from './locales/en/panels.json'
import enTools from './locales/en/tools.json'
import viCommon from './locales/vi/common.json'
import viPanels from './locales/vi/panels.json'
import viTools from './locales/vi/tools.json'

export type AppLanguage = 'en' | 'vi'
export const LANG_STORAGE_KEY = 'devforge_lang'

function detectInitialLang(): AppLanguage {
  const saved = getStorageItem(LANG_STORAGE_KEY)
  return saved === 'vi' ? 'vi' : 'en'
}

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources: {
      en: { translation: { ...enCommon, ...enTools, ...enPanels } },
      vi: { translation: { ...viCommon, ...viTools, ...viPanels } },
    },
    lng: detectInitialLang(),
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  })

  i18n.on('languageChanged', (lng) => {
    setStorageItem(LANG_STORAGE_KEY, lng === 'vi' ? 'vi' : 'en')
  })
}

export default i18n
