import React, { useEffect, useState } from 'react'
import { Typography, theme } from 'antd'
import { ClockCircleOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'

const { Text } = Typography

interface MaintenanceCountdownProps {
  estimatedEndAt: string
}

interface TimeParts {
  days: number
  hours: number
  minutes: number
  seconds: number
  expired: boolean
}

function calcTimeLeft(targetIso: string): TimeParts {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now())
  if (Number.isNaN(diff) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true }
  }
  const totalSec = Math.floor(diff / 1000)
  return {
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
    expired: false,
  }
}

export const MaintenanceCountdown: React.FC<MaintenanceCountdownProps> = ({ estimatedEndAt }) => {
  const { t } = useTranslation()
  const { token } = theme.useToken()
  const [parts, setParts] = useState<TimeParts>(() => calcTimeLeft(estimatedEndAt))

  useEffect(() => {
    const id = window.setInterval(() => setParts(calcTimeLeft(estimatedEndAt)), 1000)
    return () => window.clearInterval(id)
  }, [estimatedEndAt])

  const formattedEta = new Date(estimatedEndAt).toLocaleString()
  const units = [
    { label: t('maintenance.days'), value: parts.days },
    { label: t('maintenance.hours'), value: parts.hours },
    { label: t('maintenance.minutes'), value: parts.minutes },
    { label: t('maintenance.seconds'), value: parts.seconds },
  ]

  return (
    <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: token.colorTextSecondary, fontSize: 13 }}>
        <ClockCircleOutlined style={{ color: token.colorPrimary }} />
        <span>
          {t('maintenance.estimatedReturn')}: <strong>{formattedEta}</strong>
        </span>
      </div>

      {!parts.expired && (
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          {units.map((u) => (
            <div
              key={u.label}
              style={{
                minWidth: 68,
                padding: '10px 12px',
                borderRadius: 12,
                background: token.colorFillTertiary,
                border: `1px solid ${token.colorBorderSecondary}`,
                textAlign: 'center',
                backdropFilter: 'blur(8px)',
              }}
            >
              <div style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>
                {String(u.value).padStart(2, '0')}
              </div>
              <Text type="secondary" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.6 }}>
                {u.label}
              </Text>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
