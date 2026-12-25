import React from 'react'
import { Button, Tag, Typography, theme } from 'antd'
import { ReloadOutlined, SettingOutlined, ToolOutlined } from '@ant-design/icons'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher } from '@/core/components/common/LanguageSwitcher'
import type { MaintenanceSettings } from '@/core/types/maintenance'
import { MaintenanceCountdown } from './MaintenanceCountdown'

const { Title, Paragraph, Text } = Typography

interface MaintenanceScreenProps {
  settings: MaintenanceSettings
  onReload: () => void
}

export const MaintenanceScreen: React.FC<MaintenanceScreenProps> = ({ settings, onReload }) => {
  const { t } = useTranslation()
  const { token } = theme.useToken()

  const displayTitle = settings.title || t('maintenance.defaultTitle')
  const displayMessage = settings.message || t('maintenance.defaultMessage')

  return (
    <main
      style={{
        position: 'relative', minHeight: '100dvh', width: '100%', overflow: 'hidden',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px',
        background: `radial-gradient(circle at 20% 20%, rgba(59,130,246,0.16), transparent 45%),
                     radial-gradient(circle at 80% 80%, rgba(168,85,247,0.16), transparent 45%),
                     ${token.colorBgLayout}`,
      }}
    >
      {/* Subtle blueprint grid */}
      <div
        aria-hidden
        style={{
          position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.22,
          backgroundImage: 'linear-gradient(to right, rgba(148,163,184,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.14) 1px, transparent 1px)',
          backgroundSize: '42px 42px',
        }}
      />

      {/* Ambient animated orbs */}
      <motion.div
        aria-hidden
        animate={{ x: [0, 36, -20, 0], y: [0, -28, 22, 0], scale: [1, 1.12, 0.96, 1] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          position: 'absolute', top: '12%', left: '14%', width: 260, height: 260, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(59,130,246,0.28), transparent 70%)', filter: 'blur(28px)', pointerEvents: 'none',
        }}
      />
      <motion.div
        aria-hidden
        animate={{ x: [0, -32, 24, 0], y: [0, 26, -24, 0], scale: [1, 0.94, 1.14, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          position: 'absolute', bottom: '10%', right: '12%', width: 300, height: 300, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.26), transparent 70%)', filter: 'blur(32px)', pointerEvents: 'none',
        }}
      />

      <div style={{ position: 'absolute', top: 18, right: 20, zIndex: 10 }}>
        <LanguageSwitcher />
      </div>

      {/* Hero Glass Card */}
      <motion.section
        initial={{ opacity: 0, y: 28, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        style={{
          position: 'relative', zIndex: 2, width: '100%', maxWidth: 660, padding: '44px 32px',
          borderRadius: 24, textAlign: 'center',
          backgroundColor: token.colorBgElevated,
          border: `1px solid ${token.colorBorderSecondary}`,
          boxShadow: '0 24px 64px -16px rgba(0, 0, 0, 0.35)',
          backdropFilter: 'blur(18px)',
        }}
      >
        {/* Dual Rotating Gears Emblem */}
        <div style={{ position: 'relative', width: 104, height: 88, margin: '0 auto 20px' }}>
          <motion.div
            animate={{ scale: [1, 1.15, 1], opacity: [0.35, 0.65, 0.35] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              position: 'absolute', inset: 4, borderRadius: '50%',
              background: `radial-gradient(circle, ${token.colorPrimaryBg}, transparent 72%)`,
            }}
          />
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 9, repeat: Infinity, ease: 'linear' }}
            style={{ position: 'absolute', left: 10, top: 8, color: token.colorPrimary, fontSize: 54 }}
          >
            <SettingOutlined />
          </motion.div>
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
            style={{ position: 'absolute', right: 12, bottom: 6, color: token.colorWarning, fontSize: 34 }}
          >
            <SettingOutlined />
          </motion.div>
        </div>

        <Tag
          color="processing"
          icon={<ToolOutlined />}
          style={{ padding: '4px 14px', borderRadius: 999, fontSize: 12, fontWeight: 600, marginBottom: 16 }}
        >
          {t('maintenance.badge')}
        </Tag>

        <Title level={1} style={{ fontSize: 'clamp(1.65rem, 4vw, 2.35rem)', margin: '0 0 12px', fontWeight: 800 }}>
          {displayTitle}
        </Title>

        <Paragraph
          type="secondary"
          style={{ fontSize: 16, lineHeight: 1.7, maxWidth: 520, margin: '0 auto', whiteSpace: 'pre-line' }}
        >
          {displayMessage}
        </Paragraph>

        {settings.estimated_end_at && <MaintenanceCountdown estimatedEndAt={settings.estimated_end_at} />}

        {/* Animated Shimmer Progress Bar */}
        <div
          style={{
            position: 'relative', height: 5, width: '100%', maxWidth: 380, margin: '28px auto 24px',
            borderRadius: 999, overflow: 'hidden', backgroundColor: token.colorFillSecondary,
          }}
        >
          <motion.div
            animate={{ x: ['-45%', '120%'] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              width: '45%', height: '100%', borderRadius: 999,
              background: `linear-gradient(90deg, transparent, ${token.colorPrimary}, transparent)`,
            }}
          />
        </div>

        <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} style={{ display: 'inline-block' }}>
          <Button type="primary" size="large" icon={<ReloadOutlined />} onClick={onReload} style={{ height: 44, paddingInline: 28, borderRadius: 10 }}>
            {t('maintenance.reload')}
          </Button>
        </motion.div>

        <div style={{ marginTop: 20 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('maintenance.apologyFooter')}
          </Text>
        </div>
      </motion.section>
    </main>
  )
}
