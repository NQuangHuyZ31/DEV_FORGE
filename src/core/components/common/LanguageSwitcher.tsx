import React from 'react'
import { Segmented, Tooltip } from 'antd'
import { useTranslation } from 'react-i18next'
import type { AppLanguage } from '@/core/i18n'

export const LanguageSwitcher: React.FC = () => {
  const { i18n } = useTranslation()
  const current: AppLanguage = i18n.language === 'vi' ? 'vi' : 'en'

  return (
    <Tooltip title={current === 'en' ? 'Switch to Tiếng Việt' : 'Switch to English'}>
      <Segmented
        size="small"
        aria-label="Language Switcher"
        value={current}
        onChange={(val) => void i18n.changeLanguage(val as AppLanguage)}
        options={[
          { label: 'EN', value: 'en' },
          { label: 'VI', value: 'vi' },
        ]}
      />
    </Tooltip>
  )
}
