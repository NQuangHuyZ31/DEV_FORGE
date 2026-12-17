import React from 'react'
import { Link, Outlet } from 'react-router-dom'
import { Button, Tooltip, theme } from 'antd'
import { ArrowLeftOutlined, BulbFilled, BulbOutlined, CodeOutlined } from '@ant-design/icons'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher } from '@/core/components/common/LanguageSwitcher'
import { useTheme } from '@/core/hooks/useTheme'

export const PublicLayout: React.FC = () => {
  const { t } = useTranslation()
  const { isDarkMode, toggleTheme } = useTheme()
  const { token } = theme.useToken()

  return (
    <div
      className="relative min-h-screen flex flex-col overflow-hidden"
      style={{
        background: isDarkMode
          ? 'radial-gradient(circle at 15% 15%, rgba(22, 119, 255, 0.16), transparent 42%), radial-gradient(circle at 85% 80%, rgba(114, 46, 209, 0.16), transparent 45%), #070b14'
          : 'radial-gradient(circle at 15% 15%, rgba(22, 119, 255, 0.12), transparent 42%), radial-gradient(circle at 85% 80%, rgba(114, 46, 209, 0.1), transparent 45%), #f1f5f9',
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-30 dark:opacity-20"
        style={{
          backgroundImage: `radial-gradient(${token.colorBorder} 1px, transparent 1px)`,
          backgroundSize: '24px 24px',
        }}
      />

      <motion.div
        aria-hidden
        animate={{ x: [0, 30, -15, 0], y: [0, -25, 20, 0], scale: [1, 1.08, 0.96, 1] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full blur-3xl opacity-30"
        style={{ background: token.colorPrimary }}
      />
      <motion.div
        aria-hidden
        animate={{ x: [0, -35, 20, 0], y: [0, 25, -20, 0], scale: [1, 0.94, 1.06, 1] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -bottom-28 -right-24 w-[28rem] h-[28rem] rounded-full blur-3xl opacity-25"
        style={{ background: '#722ed1' }}
      />

      <header className="relative z-10 flex items-center justify-between px-4 sm:px-8 h-16">
        <Link
          to="/json-formatter"
          className="inline-flex items-center gap-2.5 no-underline text-slate-900 dark:text-slate-100 hover:opacity-85 transition-opacity"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#1677ff] to-[#722ed1] flex items-center justify-center shadow-sm shadow-blue-500/30">
            <CodeOutlined className="text-base !text-white" />
          </div>
          <span className="font-bold text-base tracking-tight">DevForge</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link to="/json-formatter">
            <Button type="text" icon={<ArrowLeftOutlined />} className="text-slate-600 dark:text-slate-300">
              {t('layout.backToWorkspace')}
            </Button>
          </Link>
          <LanguageSwitcher />
          <Tooltip title={isDarkMode ? t('layout.switchToLight') : t('layout.switchToDark')}>
            <Button
              type="text"
              icon={isDarkMode ? <BulbFilled style={{ color: '#fadb14' }} /> : <BulbOutlined />}
              onClick={toggleTheme}
              aria-label={isDarkMode ? t('layout.switchToLight') : t('layout.switchToDark')}
            />
          </Tooltip>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-6 sm:py-10">
        <Outlet />
      </main>
    </div>
  )
}
